const KPIS = ['Courses analysées', 'Arrêts aux stands', 'Dépassements en piste'];
const CHARTS = ['Temps perdu moyen aux stands par circuit', 'Positions gagnées après un arrêt', 'Évolution des temps au tour selon les pneus'];

export default function Dashboard() {
  return (
    <section className="page">
      <h1>Dashboard</h1>
      <p className="alert alert-info">
        Les indicateurs et graphiques seront alimentés par les données Gold dès que le pipeline Python sera branché à l’API.
      </p>

      <div className="grid kpis">
        {KPIS.map((k) => (
          <article key={k} className="card kpi">
            <span>{k}</span>
            <strong>—</strong>
          </article>
        ))}
      </div>

      <div className="grid">
        {CHARTS.map((c) => (
          <article key={c} className="card chart-placeholder">
            <h3>{c}</h3>
            <div className="placeholder-box">En attente des données</div>
          </article>
        ))}
      </div>
    </section>
  );
}
