import { config, targets } from "./config.js";
import ServiceCard from "./components/ServiceCard.jsx";
import TrafficGenerator from "./components/TrafficGenerator.jsx";
import Orders from "./components/Orders.jsx";

export default function App() {
  return (
    <div className="page">
      <header className="top">
        <div>
          <h1>Delivery &amp; Monitoring Console</h1>
          <p className="muted">
            React UI &middot; Node API &middot; Spring Boot service &middot; build <code>{config.version.slice(0, 7)}</code>
          </p>
        </div>
        <nav className="links">
          {config.grafanaUrl && <a href={config.grafanaUrl} target="_blank" rel="noreferrer">Grafana</a>}
          {config.prometheusUrl && <a href={config.prometheusUrl + "/alerts"} target="_blank" rel="noreferrer">Prometheus alerts</a>}
        </nav>
      </header>

      <section className="grid two">
        <ServiceCard target={targets.node} />
        <ServiceCard target={targets.spring} />
      </section>

      <TrafficGenerator />
      <Orders />
    </div>
  );
}
