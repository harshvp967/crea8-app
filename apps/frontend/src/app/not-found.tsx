// Each route group has its own root layout, so this page is rendered
// without global.scss. It carries its own styles, in the app's dark
// colours, and its own tab title.
const styles = `
.c8-nf{position:fixed;inset:0;display:grid;place-items:center;padding:24px;background:#0f0e13;color:#f5f3ee;font-family:Inter,ui-sans-serif,system-ui,sans-serif;text-align:center}
.c8-nf p{margin:0;color:#a29fae;font-size:14px;font-weight:700}
.c8-nf h1{margin:8px 0 20px;font-size:28px;font-weight:800;letter-spacing:-0.02em;line-height:1.1}
.c8-nf a{display:inline-flex;align-items:center;height:44px;padding:0 20px;border:1.5px solid #000;border-radius:999px;background:#00d9ff;color:#121016;font-size:15px;font-weight:600;text-decoration:none;box-shadow:0 3px 0 #000}
`;

export default function NotFound() {
  return (
    <main className="c8-nf">
      <title>Page not found · crea8.one</title>
      <style>{styles}</style>
      <div>
        <p>404</p>
        <h1>This page could not be found.</h1>
        <a href="/schedule">Back to home</a>
      </div>
    </main>
  );
}
