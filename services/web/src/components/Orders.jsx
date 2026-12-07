import { useCallback, useEffect, useState } from "react";
import { config } from "../config.js";
import { timedFetch } from "../lib/api.js";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [item, setItem] = useState("keyboard");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState(null);

  const load = useCallback(async () => {
    const r = await timedFetch(`${config.ordersUrl}/api/orders`);
    if (r.ok) setOrders(r.data);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function submit(e) {
    e.preventDefault();
    const r = await timedFetch(`${config.ordersUrl}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item, quantity: Number(quantity) }),
    });
    if (r.status === 201) {
      setMessage({ kind: "ok", text: `Order ${r.data.id} created (${r.ms} ms)` });
      load();
    } else if (r.status === 400) {
      setMessage({ kind: "warn", text: `Rejected by validation: ${r.data?.details?.join(", ")}` });
    } else {
      setMessage({ kind: "bad", text: `Request failed (status ${r.status})` });
    }
  }

  return (
    <section className="card">
      <div className="row between">
        <h2>Orders (Spring Boot)</h2>
        <span className="muted">Each order increments the <code>orders_created_total</code> metric</span>
      </div>
      <form className="controls" onSubmit={submit}>
        <label>Item<input value={item} onChange={(e) => setItem(e.target.value)} /></label>
        <label>Quantity (1-100)<input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
        <button className="primary" type="submit">Create order</button>
      </form>
      {message && <p className={`msg ${message.kind}`}>{message.text}</p>}
      <table>
        <thead><tr><th>ID</th><th>Item</th><th>Qty</th><th>Created</th></tr></thead>
        <tbody>
          {orders.length === 0 && <tr><td colSpan="4" className="muted">No orders yet</td></tr>}
          {orders.slice(0, 8).map((o) => (
            <tr key={o.id}><td><code>{o.id}</code></td><td>{o.item}</td><td>{o.quantity}</td><td>{new Date(o.createdAt).toLocaleTimeString()}</td></tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
