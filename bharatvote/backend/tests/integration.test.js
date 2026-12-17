const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const app = require('../app');
const { connectDB } = require('../config/db');
const { seedDatabase } = require('../utils/seedData');
const VotingParticipation = require('../models/VotingParticipation');
const AnonymousBallot = require('../models/AnonymousBallot');

const TEST_MONGO_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/bharatvote_test';

async function request(baseUrl, method, path, { token = null, body = null } = {}) {
  const url = `${baseUrl}${path}`;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, data: json };
}

async function runTests() {
  console.log('[Test] Connecting to MongoDB:', TEST_MONGO_URI);
  await connectDB(TEST_MONGO_URI);
  await mongoose.connection.dropDatabase();
  await seedDatabase({ force: true });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;
  console.log('[Test] Ephemeral test API listening on', baseUrl);

  try {
    // 1. Health check
    const health = await request(baseUrl, 'GET', '/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.success, true);
    console.log('✓ Health check passed');

    // 2. Voter login & dashboard
    const voterLogin = await request(baseUrl, 'POST', '/auth/login', {
      body: { email: 'aarav.voter@bharatvote.demo', password: 'Voter@1234' },
    });
    assert.strictEqual(voterLogin.status, 200);
    const voterToken = voterLogin.data.data.token;
    const voterUserId = voterLogin.data.data.user._id;
    assert.ok(voterToken);

    const dash = await request(baseUrl, 'GET', '/voters/dashboard', { token: voterToken });
    assert.strictEqual(dash.status, 200);
    const activeElection = dash.data.data.activeElections[0];
    assert.ok(activeElection, 'Seeded active election must exist');
    assert.strictEqual(activeElection.participation.hasVoted, false);
    console.log('✓ Voter login & dashboard passed');

    // 3. Candidate listing & comparison
    const candsRes = await request(baseUrl, 'GET', '/candidates');
    assert.strictEqual(candsRes.status, 200);
    const candidates = candsRes.data.data;
    assert.ok(candidates.length >= 3);

    const compareRes = await request(
      baseUrl,
      'GET',
      `/candidates/compare?ids=${candidates[0]._id},${candidates[1]._id}`
    );
    assert.strictEqual(compareRes.status, 200);
    assert.strictEqual(compareRes.data.data.length, 2);
    console.log('✓ Candidate listing & comparison passed');

    // 4. Demo voting workflow & duplicate-vote prevention & anonymity check
    const ballotRes = await request(baseUrl, 'GET', `/voting/status/${activeElection._id}`, {
      token: voterToken,
    });
    assert.strictEqual(ballotRes.status, 200);
    assert.strictEqual(ballotRes.data.data.canVoteNow, true);
    const eligibleCandidate = ballotRes.data.data.candidates[0];
    assert.ok(eligibleCandidate);

    const castRes = await request(baseUrl, 'POST', '/voting/cast', {
      token: voterToken,
      body: { electionId: activeElection._id, candidateId: eligibleCandidate._id },
    });
    assert.strictEqual(castRes.status, 201);
    assert.ok(castRes.data.data.receiptCode.startsWith('BV-RCPT-'));

    // Duplicate vote MUST fail with 409
    const dupRes = await request(baseUrl, 'POST', '/voting/cast', {
      token: voterToken,
      body: { electionId: activeElection._id, candidateId: eligibleCandidate._id },
    });
    assert.strictEqual(dupRes.status, 409);

    // Verify DB anonymity separation
    const partDoc = await VotingParticipation.findOne({
      voterId: voterUserId,
      electionId: activeElection._id,
    }).lean();
    assert.ok(partDoc);
    assert.strictEqual(partDoc.candidateId, undefined, 'Participation MUST NOT store candidateId');

    const ballotDocs = await AnonymousBallot.find({ electionId: activeElection._id }).lean();
    assert.ok(ballotDocs.length >= 1);
    for (const b of ballotDocs) {
      assert.strictEqual(b.voterId, undefined, 'AnonymousBallot MUST NOT store voterId');
      assert.strictEqual(b.userId, undefined, 'AnonymousBallot MUST NOT store userId');
    }

    // Verify active election results hide candidate tallies
    const activeResultsRes = await request(baseUrl, 'GET', `/results/${activeElection._id}`, {
      token: voterToken,
    });
    assert.strictEqual(activeResultsRes.status, 200);
    assert.strictEqual(activeResultsRes.data.data.turnoutOnly, true);
    assert.strictEqual(activeResultsRes.data.data.results.length, 0);
    console.log('✓ Anonymous voting, duplicate-vote block, and sealed active results passed');

    // 5. Register new voter & verify
    const consRes = await request(baseUrl, 'GET', '/constituencies');
    const firstConsId = consRes.data.data[0]._id;
    const regRes = await request(baseUrl, 'POST', '/auth/register', {
      body: {
        fullName: 'Integration Test Voter',
        email: 'test.voter.new@bharatvote.demo',
        password: 'Password123',
        role: 'voter',
        constituencyId: firstConsId,
      },
    });
    assert.strictEqual(regRes.status, 201);
    const newVoterId = regRes.data.data.user._id;
    console.log('✓ New voter registration passed');

    // 6. Candidate portal workflow
    const candLogin = await request(baseUrl, 'POST', '/auth/login', {
      body: { email: 'ananya.verma@bharatvote.demo', password: 'Candidate@1234' },
    });
    assert.strictEqual(candLogin.status, 200);
    const candToken = candLogin.data.data.token;
    const candMe = await request(baseUrl, 'GET', '/candidates/me/profile', { token: candToken });
    assert.strictEqual(candMe.status, 200);
    assert.ok(candMe.data.data.candidate);
    console.log('✓ Candidate portal workflow passed');

    // 7. Admin workflow: overview, suspend/reactivate, end & publish results, report
    const adminLogin = await request(baseUrl, 'POST', '/auth/login', {
      body: { email: 'admin@bharatvote.demo', password: 'Admin@1234' },
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.data.data.token;

    const overview = await request(baseUrl, 'GET', '/admin/overview', { token: adminToken });
    assert.strictEqual(overview.status, 200);
    assert.ok(overview.data.data.metrics.totalVoters >= 6);

    const suspendRes = await request(baseUrl, 'PUT', `/admin/voters/${newVoterId}/status`, {
      token: adminToken,
      body: { status: 'suspended', suspensionReason: 'Test suspension' },
    });
    assert.strictEqual(suspendRes.status, 200);

    // Suspended voter login must be blocked (403)
    const blockedLogin = await request(baseUrl, 'POST', '/auth/login', {
      body: { email: 'test.voter.new@bharatvote.demo', password: 'Password123' },
    });
    assert.strictEqual(blockedLogin.status, 403);

    // End active election and publish results
    const endRes = await request(baseUrl, 'POST', `/admin/elections/${activeElection._id}/end`, {
      token: adminToken,
    });
    assert.strictEqual(endRes.status, 200);

    const pubRes = await request(
      baseUrl,
      'POST',
      `/admin/elections/${activeElection._id}/publish-results`,
      { token: adminToken }
    );
    assert.strictEqual(pubRes.status, 200);

    const publishedResultsRes = await request(baseUrl, 'GET', `/results/${activeElection._id}`);
    assert.strictEqual(publishedResultsRes.status, 200);
    assert.strictEqual(publishedResultsRes.data.data.turnoutOnly, false);
    assert.ok(publishedResultsRes.data.data.results.length > 0);

    const reportRes = await request(
      baseUrl,
      'GET',
      `/admin/elections/${activeElection._id}/report`,
      { token: adminToken }
    );
    assert.strictEqual(reportRes.status, 200);
    assert.ok(reportRes.data.data.csv.includes('Constituency,State,Candidate'));
    console.log('✓ Admin overview, account suspension, result publishing & report export passed');

    console.log('\nALL INTEGRATION TESTS PASSED SUCCESSFULLY!');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

runTests().catch((err) => {
  console.error('[Test] Failed:', err);
  process.exit(1);
});
