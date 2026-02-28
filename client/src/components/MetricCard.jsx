export default function MetricCard({ title, value, tone }) {
  return (
    <article className={`metric-card ${tone}`}>
      <p>{title}</p>
      <h4>{value}</h4>
    </article>
  );
}
