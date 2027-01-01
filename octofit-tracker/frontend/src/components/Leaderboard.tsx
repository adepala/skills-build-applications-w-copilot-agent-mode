import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => { setRankings(data.leaderboard); setStatus('ready'); })
      .catch(() => setStatus('error'));
  }, []);
  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">Leaderboard</h2>
    {status === 'loading' && <p role="status">Loading leaderboard...</p>}
    {status === 'error' && <p role="alert">Unable to load leaderboard.</p>}
    {status === 'ready' && rankings.length === 0 && <p>No leaderboard rankings found.</p>}
    {status === 'ready' && rankings.map((ranking) => (
      <p key={ranking.rank}>{ranking.rank}. {ranking.teamName} - {ranking.totalPoints} points</p>
    ))}
  </div></section>;
}
