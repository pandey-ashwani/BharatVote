const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const VoterProfile = require('../models/VoterProfile');
const PoliticalParty = require('../models/PoliticalParty');
const Constituency = require('../models/Constituency');
const Candidate = require('../models/Candidate');
const Election = require('../models/Election');
const Nomination = require('../models/Nomination');
const VotingParticipation = require('../models/VotingParticipation');
const AnonymousBallot = require('../models/AnonymousBallot');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const { computeAndPublishResults } = require('../services/resultService');

async function seedDatabase({ force = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    console.log('[Seed] Database already contains data. Skipping auto-seed.');
    return;
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      VoterProfile.deleteMany({}),
      PoliticalParty.deleteMany({}),
      Constituency.deleteMany({}),
      Candidate.deleteMany({}),
      Election.deleteMany({}),
      Nomination.deleteMany({}),
      VotingParticipation.deleteMany({}),
      AnonymousBallot.deleteMany({}),
      Notification.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
  }

  console.log('[Seed] Seeding BharatVote fictional educational demo dataset...');

  // 1. Constituencies (Fictionalized Indian Demo Constituencies)
  const constituencies = await Constituency.insertMany([
    {
      name: 'Indraprastha Central (Demo)',
      code: 'DL-DEMO-01',
      state: 'Delhi NCT',
      district: 'New Delhi',
      type: 'Lok Sabha',
      registeredVotersCount: 6,
      pollingBoothsCount: 24,
      description:
        'Sample urban parliamentary constituency focused on public transit, clean air, and digital governance.',
      keyIssues: ['Urban Mobility', 'Clean Air & Green Parks', 'Digital Civic Services'],
      isSampleData: true,
    },
    {
      name: 'Nav Bharat Nagar (Demo)',
      code: 'MH-DEMO-02',
      state: 'Maharashtra',
      district: 'Mumbai Suburban',
      type: 'Lok Sabha',
      registeredVotersCount: 3,
      pollingBoothsCount: 30,
      description:
        'Sample coastal metropolitan constituency focused on commuter rail, housing, and flood resilience.',
      keyIssues: ['Coastal Resilience', 'Affordable Housing', 'Skill Centers'],
      isSampleData: true,
    },
    {
      name: 'Bengaluru South Tech (Demo)',
      code: 'KA-DEMO-03',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      type: 'Lok Sabha',
      registeredVotersCount: 3,
      pollingBoothsCount: 28,
      description:
        'Sample innovation corridor constituency focused on water conservation, metro connectivity, and startups.',
      keyIssues: ['Lake Restoration', 'Metro Last-Mile', 'Public Tech Schools'],
      isSampleData: true,
    },
    {
      name: 'Avadh Puram (Demo)',
      code: 'UP-DEMO-04',
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      type: 'Vidhan Sabha',
      registeredVotersCount: 2,
      pollingBoothsCount: 18,
      description:
        'Sample state assembly constituency emphasizing rural-urban agro links and healthcare clinics.',
      keyIssues: ['Primary Health Clinics', 'Agri Cold Storage', 'Solar Microgrids'],
      isSampleData: true,
    },
    {
      name: 'Marina Coastal (Demo)',
      code: 'TN-DEMO-05',
      state: 'Tamil Nadu',
      district: 'Chennai',
      type: 'Municipal',
      registeredVotersCount: 2,
      pollingBoothsCount: 15,
      description:
        'Sample municipal ward cluster prioritizing coastal sanitation, libraries, and renewable power.',
      keyIssues: ['Zero-Waste Wards', 'Public Libraries', 'Stormwater Drainage'],
      isSampleData: true,
    },
  ]);

  const [cDelhi, cMumbai, cBengaluru, cLucknow, cChennai] = constituencies;

  // 2. Fictional Political Parties
  const parties = await PoliticalParty.insertMany([
    {
      name: 'Janata Vikas Manch',
      shortName: 'JVM',
      symbolName: 'Rising Sun & Gear',
      symbolIcon: 'Sun',
      colorHex: '#FF9933',
      foundedYear: 2018,
      ideology: 'Digital Infrastructure, Youth Employment & Civic Transparency (Sample)',
      headquarters: 'New Delhi (Demo)',
      description:
        'Fictional sample party dedicated to modern public infrastructure, transparent budgeting, and STEM education.',
      manifestoHighlights: [
        '100% paperless municipal service delivery',
        'District-level youth innovation fellowships',
        'Electric bus fleet expansion across metro wards',
      ],
      isSampleData: true,
    },
    {
      name: 'Rashtriya Pragati Dal',
      shortName: 'RPD',
      symbolName: 'Green Banyan Tree',
      symbolIcon: 'Trees',
      colorHex: '#138808',
      foundedYear: 2015,
      ideology: 'Sustainable Ecology, Healthcare Access & Cooperative Farming (Sample)',
      headquarters: 'Bengaluru (Demo)',
      description:
        'Fictional sample party focused on green urban planning, lake rejuvenation, and neighborhood primary clinics.',
      manifestoHighlights: [
        'Neighborhood mohalla wellness & diagnostic clinics',
        'Zero-waste ward recycling incentives',
        'Rooftop solar subsidies for middle-income homes',
      ],
      isSampleData: true,
    },
    {
      name: 'Naya Bharat Sangh',
      shortName: 'NBS',
      symbolName: 'Ashoka Compass',
      symbolIcon: 'Compass',
      colorHex: '#1D4ED8',
      foundedYear: 2021,
      ideology: 'Good Governance, Education Reform & Smart Mobility (Sample)',
      headquarters: 'Mumbai (Demo)',
      description:
        'Fictional sample party advocating data-driven civic audits, safer streets, and vocational apprenticeships.',
      manifestoHighlights: [
        'Public dashboard for every rupee of ward spending',
        'Safe pedestrian & cycling corridors near schools',
        'Free high-speed community learning hubs',
      ],
      isSampleData: true,
    },
    {
      name: 'Swaraj Seva Party',
      shortName: 'SSP',
      symbolName: 'Handloom Wheel',
      symbolIcon: 'Award',
      colorHex: '#7C3AED',
      foundedYear: 2012,
      ideology: 'Local Self-Governance, Artisan Support & Social Equity (Sample)',
      headquarters: 'Lucknow (Demo)',
      description:
        'Fictional sample party championing panchayat empowerment, artisan credit cooperatives, and women safety.',
      manifestoHighlights: [
        'Interest-free microcredit for women self-help groups',
        '24x7 women safety rapid-response helplines',
        'Direct artisan e-commerce export portals',
      ],
      isSampleData: true,
    },
    {
      name: 'Independent Civic Forum',
      shortName: 'ICF',
      symbolName: 'Open Book',
      symbolIcon: 'BookOpen',
      colorHex: '#0F766E',
      foundedYear: 2023,
      ideology: 'Non-Partisan Citizen Assemblies & Ward Accountability (Sample)',
      headquarters: 'Chennai (Demo)',
      description:
        'Fictional independent coalition of teachers, engineers, and resident welfare volunteers.',
      manifestoHighlights: [
        'Monthly citizen town halls with live Q&A',
        'Rainwater harvesting mandates for all public buildings',
        'Open-data air and water quality sensors in every ward',
      ],
      isSampleData: true,
    },
  ]);

  const [pJVM, pRPD, pNBS, pSSP, pICF] = parties;

  // 3. Users (Admin, Voters, Candidates)
  const [adminHash, voterHash, candHash] = await Promise.all([
    bcrypt.hash('Admin@1234', 10),
    bcrypt.hash('Voter@1234', 10),
    bcrypt.hash('Candidate@1234', 10),
  ]);

  const adminUser = await User.create({
    fullName: 'Chief Election Simulator (Demo)',
    email: 'admin@bharatvote.demo',
    phone: '+91 90000 00001',
    passwordHash: adminHash,
    role: 'admin',
    status: 'active',
  });

  const voterSeeds = [
    {
      fullName: 'Aarav Sharma (Demo Voter)',
      email: 'aarav.voter@bharatvote.demo',
      phone: '+91 98111 10001',
      constituency: cDelhi,
      voterIdNumber: 'BV-DEMO-100001',
      gender: 'Male',
      address: '14 Connaught Enclave, New Delhi (Demo)',
    },
    {
      fullName: 'Priya Nair (Demo Voter)',
      email: 'priya.voter@bharatvote.demo',
      phone: '+91 98111 10002',
      constituency: cDelhi,
      voterIdNumber: 'BV-DEMO-100002',
      gender: 'Female',
      address: '22 Janpath Apartments, New Delhi (Demo)',
    },
    {
      fullName: 'Rohan Deshpande (Demo Voter)',
      email: 'rohan.voter@bharatvote.demo',
      phone: '+91 98111 10003',
      constituency: cMumbai,
      voterIdNumber: 'BV-DEMO-100003',
      gender: 'Male',
      address: '7 Bandra Seaface Lane, Mumbai (Demo)',
    },
    {
      fullName: 'Meera Krishnan (Demo Voter)',
      email: 'meera.voter@bharatvote.demo',
      phone: '+91 98111 10004',
      constituency: cBengaluru,
      voterIdNumber: 'BV-DEMO-100004',
      gender: 'Female',
      address: '45 Jayanagar 4th Block, Bengaluru (Demo)',
    },
    {
      fullName: 'Kabir Siddiqui (Demo Voter)',
      email: 'kabir.voter@bharatvote.demo',
      phone: '+91 98111 10005',
      constituency: cDelhi,
      voterIdNumber: 'BV-DEMO-100005',
      gender: 'Male',
      address: '9 Karol Bagh Terrace, New Delhi (Demo)',
    },
    {
      fullName: 'Sneha Kulkarni (Demo Voter)',
      email: 'sneha.voter@bharatvote.demo',
      phone: '+91 98111 10006',
      constituency: cMumbai,
      voterIdNumber: 'BV-DEMO-100006',
      gender: 'Female',
      address: '18 Andheri West, Mumbai (Demo)',
    },
  ];

  const createdVoters = [];
  for (const vs of voterSeeds) {
    const user = await User.create({
      fullName: vs.fullName,
      email: vs.email,
      phone: vs.phone,
      passwordHash: voterHash,
      role: 'voter',
      status: 'active',
    });
    const profile = await VoterProfile.create({
      userId: user._id,
      voterIdNumber: vs.voterIdNumber,
      dateOfBirth: new Date('1996-05-14'),
      gender: vs.gender,
      address: vs.address,
      state: vs.constituency.state,
      district: vs.constituency.district,
      constituencyId: vs.constituency._id,
      verificationStatus: 'verified',
      verifiedBy: adminUser._id,
      verifiedAt: new Date(),
    });
    createdVoters.push({ user, profile, constituency: vs.constituency });
  }

  // 4. Fictional Candidates
  const candidateSeeds = [
    {
      fullName: 'Dr. Ananya Verma (Sample)',
      email: 'ananya.verma@bharatvote.demo',
      party: pJVM,
      constituency: cDelhi,
      age: 41,
      education: 'Ph.D. Urban Policy, IIT Delhi (Fictional)',
      experience: '12 years in municipal governance & transit planning',
      photoUrl: 'https://ui-avatars.com/api/?name=Ananya+Verma&background=FF9933&color=fff&size=256',
      biography:
        'Fictional civic policy researcher championing clean public buses, shaded footpaths, and transparent ward budgets across Indraprastha Central.',
      manifestoTitle: 'Smart, Clean & Accountable Indraprastha 2030',
      manifestoSummary:
        'Zero-emission neighborhood transit, solar-powered public schools, and real-time grievance tracking.',
      manifestoSections: [
        {
          title: 'Clean Air & Urban Greening',
          summary: 'Expand urban canopy by 50,000 native trees and deploy ward-level AQI monitors.',
          keyPoints: [
            '200 electric feeder shuttles connecting metro stations',
            'Mandatory construction dust sensors',
            'Revitalized neighborhood parks with rainwater recharge',
          ],
        },
        {
          title: 'Digital Citizen Services',
          summary: 'Single-window mobile access for certificates, permits, and civic issue resolution.',
          keyPoints: [
            '72-hour SLA for streetlight and pothole repairs',
            'Open public expenditure ledger',
          ],
        },
      ],
      developmentPlans: [
        {
          sector: 'Transport',
          title: 'Electric Metro-Feeder Ring',
          description: 'Launch frequent zero-emission mini-buses connecting residential blocks to metro hubs.',
          timeline: '2026–2027',
          estimatedImpact: 'Reduces daily commute time by 25% for 80,000 residents (Demo)',
        },
        {
          sector: 'Education',
          title: 'Model STEM & AI Labs',
          description: 'Equip every public secondary school with robotics and coding labs.',
          timeline: '2026–2028',
          estimatedImpact: '15,000 students trained annually (Demo)',
        },
      ],
      isFeatured: true,
    },
    {
      fullName: 'Vikramaditya Rao (Sample)',
      email: 'vikram.rao@bharatvote.demo',
      party: pRPD,
      constituency: cDelhi,
      age: 46,
      education: 'M.Sc. Environmental Engineering (Fictional)',
      experience: '15 years leading community water & health initiatives',
      photoUrl: 'https://ui-avatars.com/api/?name=Vikramaditya+Rao&background=138808&color=fff&size=256',
      biography:
        'Fictional environmental engineer committed to neighborhood primary clinics, urban rainwater lakes, and affordable clean energy.',
      manifestoTitle: 'Green Homes, Healthy Families',
      manifestoSummary:
        'Prioritizing primary healthcare clinics in every sector, zero-waste recycling, and rooftop solar.',
      manifestoSections: [
        {
          title: 'Neighborhood Healthcare',
          summary: 'Walkable primary health & diagnostics within 1.5 km of every household.',
          keyPoints: [
            'Free preventive screening camps every month',
            'Digital health cards linked to local pharmacies',
          ],
        },
        {
          title: 'Water & Waste Circularity',
          summary: 'Decentralized composting and greywater recycling in residential colonies.',
          keyPoints: ['100% ward waste segregation', 'Rebate on water bills for rainwater harvesting'],
        },
      ],
      developmentPlans: [
        {
          sector: 'Healthcare',
          title: '24x7 Ward Wellness Clinics',
          description: 'Establish 18 solar-backed primary clinics with tele-consultation.',
          timeline: '2026–2027',
          estimatedImpact: 'Serves 120,000 citizens with zero out-of-pocket diagnostics (Demo)',
        },
      ],
      isFeatured: true,
    },
    {
      fullName: 'Kavita Iyer (Sample)',
      email: 'kavita.iyer@bharatvote.demo',
      party: pNBS,
      constituency: cDelhi,
      age: 37,
      education: 'MBA Public Finance, IIM (Fictional)',
      experience: '10 years in civic fintech & MSME skill programs',
      photoUrl: 'https://ui-avatars.com/api/?name=Kavita+Iyer&background=1D4ED8&color=fff&size=256',
      biography:
        'Fictional public finance specialist focused on youth apprenticeships, safe street lighting, and open municipal audits.',
      manifestoTitle: 'Youth Skills & Transparent Governance',
      manifestoSummary:
        'Creating local apprenticeship hubs, safer pedestrian streets, and quarterly citizen budget audits.',
      manifestoSections: [
        {
          title: 'Jobs & Entrepreneurship',
          summary: 'Partner with local enterprises for paid youth apprenticeships.',
          keyPoints: [
            '3 neighborhood co-working & skill hubs',
            'Fast-track micro-licenses for women entrepreneurs',
          ],
        },
      ],
      developmentPlans: [
        {
          sector: 'Employment',
          title: 'District Youth Apprenticeship Hub',
          description: 'Connect 5,000 graduates per year with paid industry training.',
          timeline: '2026–2028',
          estimatedImpact: '75% placement goal within 6 months (Demo)',
        },
      ],
      isFeatured: true,
    },
    {
      fullName: 'Arjun Deshmukh (Sample)',
      email: 'arjun.deshmukh@bharatvote.demo',
      party: pJVM,
      constituency: cMumbai,
      age: 44,
      education: 'B.Tech Civil Engineering (Fictional)',
      experience: '14 years in coastal infrastructure & urban drainage',
      photoUrl: 'https://ui-avatars.com/api/?name=Arjun+Deshmukh&background=142B4A&color=fff&size=256',
      biography:
        'Fictional infrastructure planner working on monsoon flood-proofing, safer commuter stations, and affordable rental housing.',
      manifestoTitle: 'Monsoon-Ready Nav Bharat Nagar',
      manifestoSummary:
        'Modern stormwater pumping stations, upgraded local stations, and coastal green buffers.',
      manifestoSections: [
        {
          title: 'Flood Resilience & Housing',
          summary: 'Upgrade tidal drainage gates and promote energy-efficient housing.',
          keyPoints: ['Smart water-level IoT alerts', 'Shadowed pedestrian skywalks'],
        },
      ],
      developmentPlans: [
        {
          sector: 'Infrastructure',
          title: 'Smart Monsoon Drainage Grid',
          description: 'Automated floodgates and permeable pavements in low-lying wards.',
          timeline: '2026–2027',
          estimatedImpact: 'Protects 45 flood-prone neighborhoods (Demo)',
        },
      ],
      isFeatured: false,
    },
    {
      fullName: 'Neha Gowda (Sample)',
      email: 'neha.gowda@bharatvote.demo',
      party: pICF,
      constituency: cBengaluru,
      age: 35,
      education: 'M.Tech Computer Science (Fictional)',
      experience: '9 years in lake conservation & civic open data',
      photoUrl: 'https://ui-avatars.com/api/?name=Neha+Gowda&background=0F766E&color=fff&size=256',
      biography:
        'Fictional civic technologist uniting resident associations to restore urban lakes and expand public libraries.',
      manifestoTitle: 'Lakes, Metro & Open Civic Tech',
      manifestoSummary:
        'Reviving 12 neighborhood lakes and building community digital libraries.',
      manifestoSections: [
        {
          title: 'Lake Rejuvenation',
          summary: 'Zero untreated sewage into lakes with citizen-monitored water sensors.',
          keyPoints: ['Walking trails around 12 restored lakes', 'Solar streetlighting'],
        },
      ],
      developmentPlans: [
        {
          sector: 'Environment',
          title: 'Bengaluru South Lake Corridor',
          description: 'Construct wetland bio-filters and pedestrian greenways.',
          timeline: '2026–2028',
          estimatedImpact: 'Restores groundwater table across 8 wards (Demo)',
        },
      ],
      isFeatured: true,
    },
  ];

  const createdCandidates = [];
  for (const cs of candidateSeeds) {
    const user = await User.create({
      fullName: cs.fullName,
      email: cs.email,
      phone: '+91 98222 20000',
      passwordHash: candHash,
      role: 'candidate',
      status: 'active',
      avatarUrl: cs.photoUrl,
    });
    const candidate = await Candidate.create({
      userId: user._id,
      fullName: cs.fullName,
      photoUrl: cs.photoUrl,
      partyId: cs.party._id,
      constituencyId: cs.constituency._id,
      age: cs.age,
      education: cs.education,
      experience: cs.experience,
      biography: cs.biography,
      manifestoTitle: cs.manifestoTitle,
      manifestoSummary: cs.manifestoSummary,
      manifestoSections: cs.manifestoSections,
      developmentPlans: cs.developmentPlans,
      verificationStatus: 'verified',
      isFeatured: cs.isFeatured,
      isSampleData: true,
    });
    createdCandidates.push(candidate);
  }

  const [candAnanya, candVikram, candKavita, candArjun, candNeha] = createdCandidates;

  // 5. Demo Elections
  const now = new Date();
  const days = (n) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);

  const activeLokSabhaElection = await Election.create({
    title: '2026 National Lok Sabha Demo Simulation',
    description:
      'Flagship educational parliamentary election simulation across sample Indian constituencies. Explore manifestos, compare candidates, and test anonymous demo voting.',
    electionType: 'lok_sabha',
    status: 'active',
    nominationStartDate: days(-14),
    nominationEndDate: days(-3),
    votingStartDate: days(-1),
    votingEndDate: days(7),
    constituencyIds: [cDelhi._id, cMumbai._id, cBengaluru._id],
    allowLiveTurnout: true,
    createdBy: adminUser._id,
  });

  const upcomingMunicipalElection = await Election.create({
    title: '2026 Metro Municipal Civic Simulation',
    description:
      'Upcoming municipal ward simulation focused on local sanitation, roads, and neighborhood clinics. Nominations are currently open.',
    electionType: 'municipal',
    status: 'upcoming',
    nominationStartDate: days(-2),
    nominationEndDate: days(10),
    votingStartDate: days(12),
    votingEndDate: days(16),
    constituencyIds: [cDelhi._id, cChennai._id],
    allowLiveTurnout: true,
    createdBy: adminUser._id,
  });

  const pastVidhanSabhaElection = await Election.create({
    title: '2025 Vidhan Sabha Civic Simulation (Archived Results)',
    description:
      'Completed state assembly simulation with published demo results, turnout breakdowns, and chart analytics.',
    electionType: 'vidhan_sabha',
    status: 'ended',
    nominationStartDate: days(-90),
    nominationEndDate: days(-70),
    votingStartDate: days(-60),
    votingEndDate: days(-55),
    constituencyIds: [cDelhi._id, cLucknow._id],
    allowLiveTurnout: true,
    createdBy: adminUser._id,
  });

  await Election.create({
    title: '2026 University & Panchayat Youth Simulation',
    description:
      'Interactive student & panchayat governance simulation designed for college civic clubs.',
    electionType: 'student',
    status: 'upcoming',
    nominationStartDate: days(2),
    nominationEndDate: days(15),
    votingStartDate: days(18),
    votingEndDate: days(21),
    constituencyIds: [cBengaluru._id, cChennai._id],
    allowLiveTurnout: true,
    createdBy: adminUser._id,
  });

  // 6. Approved Nominations
  await Nomination.insertMany([
    // Active 2026 Lok Sabha Simulation
    {
      candidateId: candAnanya._id,
      electionId: activeLokSabhaElection._id,
      constituencyId: cDelhi._id,
      partyId: pJVM._id,
      status: 'approved',
      statement: 'Committed to clean transit and transparent ward budgets (Demo).',
      reviewedBy: adminUser._id,
      reviewedAt: days(-2),
    },
    {
      candidateId: candVikram._id,
      electionId: activeLokSabhaElection._id,
      constituencyId: cDelhi._id,
      partyId: pRPD._id,
      status: 'approved',
      statement: 'Focused on green wards and primary clinics (Demo).',
      reviewedBy: adminUser._id,
      reviewedAt: days(-2),
    },
    {
      candidateId: candKavita._id,
      electionId: activeLokSabhaElection._id,
      constituencyId: cDelhi._id,
      partyId: pNBS._id,
      status: 'approved',
      statement: 'Youth apprenticeships and open public audits (Demo).',
      reviewedBy: adminUser._id,
      reviewedAt: days(-2),
    },
    {
      candidateId: candArjun._id,
      electionId: activeLokSabhaElection._id,
      constituencyId: cMumbai._id,
      partyId: pJVM._id,
      status: 'approved',
      statement: 'Monsoon resilience for Mumbai wards (Demo).',
      reviewedBy: adminUser._id,
      reviewedAt: days(-2),
    },
    {
      candidateId: candNeha._id,
      electionId: activeLokSabhaElection._id,
      constituencyId: cBengaluru._id,
      partyId: pICF._id,
      status: 'approved',
      statement: 'Restoring Bengaluru lakes and civic open data (Demo).',
      reviewedBy: adminUser._id,
      reviewedAt: days(-2),
    },
    // Upcoming Municipal Election (some pending for Admin review!)
    {
      candidateId: candAnanya._id,
      electionId: upcomingMunicipalElection._id,
      constituencyId: cDelhi._id,
      partyId: pJVM._id,
      status: 'submitted',
      statement: 'Municipal civic modernization nomination (Demo).',
    },
    // Past 2025 Simulation
    {
      candidateId: candAnanya._id,
      electionId: pastVidhanSabhaElection._id,
      constituencyId: cDelhi._id,
      partyId: pJVM._id,
      status: 'approved',
      reviewedBy: adminUser._id,
      reviewedAt: days(-65),
    },
    {
      candidateId: candVikram._id,
      electionId: pastVidhanSabhaElection._id,
      constituencyId: cDelhi._id,
      partyId: pRPD._id,
      status: 'approved',
      reviewedBy: adminUser._id,
      reviewedAt: days(-65),
    },
    {
      candidateId: candKavita._id,
      electionId: pastVidhanSabhaElection._id,
      constituencyId: cDelhi._id,
      partyId: pNBS._id,
      status: 'approved',
      reviewedBy: adminUser._id,
      reviewedAt: days(-65),
    },
  ]);

  // 7. Seed Participation & Anonymous Ballots for the 2025 Archived Election (separated!)
  // Also seed 1 voter (Priya) in the active 2026 election so turnout starts > 0, leaving Aarav ready to vote!
  const delhiVoters = createdVoters.filter((v) => v.constituency._id.equals(cDelhi._id));
  for (let i = 0; i < delhiVoters.length; i++) {
    const dv = delhiVoters[i];
    await VotingParticipation.create({
      voterId: dv.user._id,
      voterProfileId: dv.profile._id,
      electionId: pastVidhanSabhaElection._id,
      constituencyId: cDelhi._id,
      receiptCode: `BV-RCPT-20250901-DEMO0${i + 1}`,
      participatedAt: days(-57),
    });
  }

  // Anonymous ballots for 2025 archived election (unlinked from voters!)
  const pastBallotDistribution = [
    { candidateId: candAnanya._id, count: 2 },
    { candidateId: candVikram._id, count: 1 },
  ];
  // Wait: 3 delhiVoters participated -> 3 anonymous ballots! (Keep 1:1 count integrity!)
  for (const item of pastBallotDistribution) {
    for (let j = 0; j < item.count; j++) {
      await AnonymousBallot.create({
        electionId: pastVidhanSabhaElection._id,
        constituencyId: cDelhi._id,
        candidateId: item.candidateId,
        ballotToken: crypto.randomBytes(24).toString('hex'),
        castAt: days(-57),
      });
    }
  }

  await computeAndPublishResults({
    electionId: pastVidhanSabhaElection._id,
    adminUserId: adminUser._id,
    publish: true,
  });

  // 1 sample vote already cast in active 2026 election by Priya (leaving Aarav unvoted!)
  const priya = createdVoters[1];
  await VotingParticipation.create({
    voterId: priya.user._id,
    voterProfileId: priya.profile._id,
    electionId: activeLokSabhaElection._id,
    constituencyId: cDelhi._id,
    receiptCode: 'BV-RCPT-20261217-PRIYA1',
    participatedAt: days(-0.2),
  });
  await AnonymousBallot.create({
    electionId: activeLokSabhaElection._id,
    constituencyId: cDelhi._id,
    candidateId: candAnanya._id,
    ballotToken: crypto.randomBytes(24).toString('hex'),
    castAt: days(-0.2),
  });

  // 8. Notifications & Audit Logs
  await Notification.insertMany([
    {
      audienceRole: 'all',
      title: 'Welcome to BharatVote (Educational Simulation)',
      message:
        'Explore sample Indian constituencies, candidate manifestos, and cast an anonymous demo ballot in the 2026 Lok Sabha Demo Simulation.',
      type: 'announcement',
      relatedElectionId: activeLokSabhaElection._id,
    },
    {
      audienceRole: 'voter',
      title: 'Polling Open: 2026 National Lok Sabha Demo Simulation',
      message:
        'Demo voting is currently active. Review approved candidates in your constituency before confirming your choice.',
      type: 'election',
      relatedElectionId: activeLokSabhaElection._id,
    },
    {
      audienceRole: 'candidate',
      title: 'Municipal Simulation Nominations Open',
      message:
        'Candidates can submit or update their manifestos and development plans prior to the nomination deadline.',
      type: 'nomination',
      relatedElectionId: upcomingMunicipalElection._id,
    },
    {
      audienceRole: 'all',
      title: '2025 Vidhan Sabha Simulation Results Published',
      message:
        'View interactive turnout and vote-share charts in the Election Results tab.',
      type: 'result',
      relatedElectionId: pastVidhanSabhaElection._id,
    },
  ]);

  await AuditLog.insertMany([
    {
      actorId: adminUser._id,
      actorRole: 'admin',
      actorEmail: adminUser.email,
      action: 'DEMO_DATASET_SEEDED',
      resourceType: 'System',
      details: { constituencies: constituencies.length, parties: parties.length },
    },
    {
      actorId: adminUser._id,
      actorRole: 'admin',
      actorEmail: adminUser.email,
      action: 'RESULTS_PUBLISHED',
      resourceType: 'Election',
      resourceId: pastVidhanSabhaElection._id.toString(),
      details: { title: pastVidhanSabhaElection.title },
    },
  ]);

  console.log('[Seed] BharatVote demo data seeded successfully!');
}

async function seedDatabaseIfEmpty() {
  return seedDatabase({ force: false });
}

if (require.main === module) {
  const force = process.argv.includes('--force');
  connectDB()
    .then(() => seedDatabase({ force }))
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}

module.exports = {
  seedDatabase,
  seedDatabaseIfEmpty,
};
