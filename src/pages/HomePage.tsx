import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <section className="home-page">
      <div className="home-hero">
        <h2>Welcome to PDC Project Management</h2>
        <p>
          Track fixture design, NCP programming, and machining schedules in one place.
          Plan finish dates use working days (weekends and public holidays excluded).
        </p>
        <div className="home-hero__actions">
          <Link to="/schedule" className="btn btn--primary btn--lg">
            Open Schedule Tracker
          </Link>
          <Link to="/holidays" className="btn btn--ghost btn--lg">
            Public Holidays
          </Link>
        </div>
      </div>
      <div className="home-features">
        <article>
          <h3>Schedule table</h3>
          <p>Add, edit, and delete project parts with full milestone dates and status.</p>
        </article>
        <article>
          <h3>Gantt timeline</h3>
          <p>Visualize fixture design, NCP, and machining stages by day or week.</p>
        </article>
        <article>
          <h3>Dashboard</h3>
          <p>See totals, delays, in-progress work, and upcoming machining at a glance.</p>
        </article>
        <article>
          <h3>Public holidays</h3>
          <p>Maintain holiday dates excluded from plan finish working-day calculations.</p>
        </article>
      </div>
    </section>
  );
}
