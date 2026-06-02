import type { DashboardStats } from '../types/schedule';

interface DashboardProps {
  stats: DashboardStats;
}

const CARDS: Array<{
  key: keyof DashboardStats;
  label: string;
  hint: string;
  accent: string;
}> = [
  { key: 'total', label: 'Total Items', hint: 'All schedule entries', accent: 'card--blue' },
  {
    key: 'completed',
    label: 'Completed',
    hint: 'Status = Completed',
    accent: 'card--green',
  },
  {
    key: 'delayed',
    label: 'Delayed',
    hint: 'Past due or flagged',
    accent: 'card--red',
  },
  {
    key: 'inProgress',
    label: 'In Progress',
    hint: 'Active workflow stages',
    accent: 'card--amber',
  },
  {
    key: 'upcomingMachining',
    label: 'Machining (7 days)',
    hint: 'Upcoming within a week',
    accent: 'card--purple',
  },
];

export function Dashboard({ stats }: DashboardProps) {
  return (
    <section className="dashboard" aria-label="Schedule summary">
      {CARDS.map(({ key, label, hint, accent }) => (
        <article key={key} className={`stat-card ${accent}`}>
          <p className="stat-card__label">{label}</p>
          <p className="stat-card__value">{stats[key]}</p>
          <p className="stat-card__hint">{hint}</p>
        </article>
      ))}
    </section>
  );
}
