export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatElectionType(type?: string): string {
  switch (type) {
    case 'lok_sabha':
      return 'Lok Sabha (Demo)';
    case 'vidhan_sabha':
      return 'Vidhan Sabha (Demo)';
    case 'municipal':
      return 'Municipal Election';
    case 'panchayat':
      return 'Panchayat Election';
    case 'student':
      return 'Student Election';
    default:
      return 'Demo Election';
  }
}

export function getCandidateAvatarUrl(name: string, photoUrl?: string, bg = '142B4A'): string {
  if (photoUrl && photoUrl.trim().length > 0) return photoUrl;
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${bg}&color=ffffff&size=256`;
}
