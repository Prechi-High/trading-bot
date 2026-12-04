import { useEffect, useState } from "react";

const shimmer = "skeleton-loading-shimmer";

function Bar({
  width,
  height = 12,
  radius = 999,
}: {
  width: string;
  height?: number;
  radius?: number;
}) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "block",
        width,
        height,
        borderRadius: radius,
        background: "#edf1f3",
      }}
      className={shimmer}
    />
  );
}

function Button({ width }: { width: string }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "block",
        width,
        height: 44,
        borderRadius: 12,
        background: "#edf1f3",
      }}
      className={shimmer}
    />
  );
}

function LandingSkeleton() {
  return (
    <div
      aria-hidden="true"
      style={{
        minHeight: "100vh",
        width: "100%",
        overflow: "hidden",
        background: "#fff",
        color: "#001b2e",
      }}
    >
      <style>{`
        @keyframes skeleton-shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .skeleton-loading-shimmer {
          background: linear-gradient(90deg, #edf1f3 25%, #f8fafb 50%, #edf1f3 75%) !important;
          background-size: 400% 100% !important;
          animation: skeleton-shimmer 1.35s ease-in-out infinite;
        }
        .skeleton-shell {
          width: min(1152px, calc(100% - 32px));
          margin: 0 auto;
        }
        .skeleton-nav {
          height: 72px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
        }
        .skeleton-nav-links {
          display: flex;
          align-items: center;
          gap: 28px;
        }
        .skeleton-nav-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .skeleton-hero {
          display: grid;
          grid-template-columns: 1.05fr .95fr;
          align-items: center;
          gap: 48px;
          padding: 64px 0 72px;
        }
        .skeleton-hero-copy {
          max-width: 590px;
        }
        .skeleton-hero-actions {
          display: flex;
          gap: 12px;
          margin-top: 30px;
        }
        .skeleton-features {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          margin-top: 42px;
        }
        .skeleton-feature {
          display: grid;
          grid-template-columns: 32px 1fr;
          gap: 12px;
        }
        .skeleton-preview {
          min-height: 390px;
          border: 1px solid #e3eaed;
          border-radius: 24px;
          padding: 20px;
          display: grid;
          grid-template-columns: 120px 1fr;
          gap: 20px;
        }
        .skeleton-sidebar {
          border-right: 1px solid #e3eaed;
          padding-right: 16px;
        }
        .skeleton-main-card {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .skeleton-metrics {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        .skeleton-metric,
        .skeleton-chart {
          border: 1px solid #e3eaed;
          border-radius: 16px;
          padding: 14px;
        }
        .skeleton-chart {
          height: 128px;
          display: flex;
          align-items: end;
          gap: 8px;
          overflow: hidden;
        }
        .skeleton-chart-bar {
          flex: 1;
          min-width: 8px;
          border-radius: 8px 8px 2px 2px;
          background: #edf1f3;
        }
        .skeleton-section {
          padding: 64px 0;
        }
        .skeleton-section-soft {
          background: #f6fbe9;
        }
        .skeleton-heading {
          max-width: 560px;
        }
        .skeleton-cards {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
          margin-top: 36px;
        }
        .skeleton-card {
          min-height: 170px;
          border: 1px solid #e3eaed;
          border-radius: 18px;
          padding: 20px;
          background: #fff;
        }
        .skeleton-cards-3 {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        .skeleton-plans {
          margin-top: 36px;
        }
        .skeleton-footer {
          min-height: 96px;
          border-top: 1px solid #e3eaed;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        @media (max-width: 767px) {
          .skeleton-shell {
            width: min(100% - 24px, 640px);
          }
          .skeleton-nav {
            height: 68px;
          }
          .skeleton-nav-links {
            display: none;
          }
          .skeleton-nav-actions {
            gap: 6px;
          }
          .skeleton-nav-actions span:first-child {
            display: none !important;
          }
          .skeleton-hero {
            display: block;
            padding: 42px 0 52px;
          }
          .skeleton-hero-copy {
            max-width: none;
          }
          .skeleton-hero-actions {
            margin-top: 24px;
          }
          .skeleton-features {
            grid-template-columns: 1fr;
            gap: 18px;
            margin-top: 32px;
          }
          .skeleton-preview {
            display: none;
          }
          .skeleton-section {
            padding: 48px 0;
          }
          .skeleton-cards,
          .skeleton-cards-3 {
            grid-template-columns: 1fr;
            gap: 12px;
            margin-top: 28px;
          }
          .skeleton-card {
            min-height: 138px;
          }
          .skeleton-footer {
            min-height: 84px;
          }
        }
      `}</style>

      <header style={{ borderBottom: "1px solid #e3eaed" }}>
        <div className="skeleton-shell skeleton-nav">
          <Bar width="172px" height={42} radius={10} />
          <nav className="skeleton-nav-links">
            <Bar width="42px" height={10} />
            <Bar width="76px" height={10} />
            <Bar width="58px" height={10} />
            <Bar width="42px" height={10} />
          </nav>
          <div className="skeleton-nav-actions">
            <Bar width="62px" height={12} />
            <Button width="72px" />
            <Button width="78px" />
          </div>
        </div>
      </header>

      <main>
        <section className="skeleton-shell skeleton-hero">
          <div className="skeleton-hero-copy">
            <Bar width="150px" height={10} />
            <div style={{ marginTop: 18 }}>
              <Bar width="min(520px, 94%)" height={34} radius={8} />
              <div style={{ marginTop: 9 }}>
                <Bar width="min(430px, 80%)" height={34} radius={8} />
              </div>
            </div>
            <div style={{ marginTop: 20 }}>
              <Bar width="min(500px, 92%)" height={13} />
              <div style={{ marginTop: 8 }}><Bar width="min(440px, 80%)" height={13} /></div>
              <div style={{ marginTop: 8 }}><Bar width="min(360px, 66%)" height={13} /></div>
            </div>
            <div className="skeleton-hero-actions">
              <Button width="174px" />
              <Button width="94px" />
            </div>

            <div className="skeleton-features">
              {[1, 2, 3].map((item) => (
                <div className="skeleton-feature" key={item}>
                  <Bar width="32px" height={32} radius={12} />
                  <div>
                    <Bar width="110px" height={11} />
                    <div style={{ marginTop: 7 }}><Bar width="150px" height={9} /></div>
                    <div style={{ marginTop: 5 }}><Bar width="126px" height={9} /></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="skeleton-preview">
            <aside className="skeleton-sidebar">
              <Bar width="76px" height={11} />
              <div style={{ marginTop: 22, display: "grid", gap: 13 }}>
                {[76, 92, 66, 82, 72, 92, 86].map((width, index) => (
                  <Bar key={index} width={`${width}%`} height={9} />
                ))}
              </div>
            </aside>
            <div className="skeleton-main-card">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                <div>
                  <Bar width="116px" height={11} />
                  <div style={{ marginTop: 7 }}><Bar width="168px" height={9} /></div>
                </div>
                <Bar width="122px" height={26} radius={999} />
              </div>
              <div className="skeleton-metrics">
                <div className="skeleton-metric"><Bar width="78px" height={9} /><div style={{ marginTop: 9 }}><Bar width="104px" height={19} radius={6} /></div></div>
                <div className="skeleton-metric"><Bar width="70px" height={9} /><div style={{ marginTop: 9 }}><Bar width="82px" height={19} radius={6} /></div></div>
              </div>
              <div className="skeleton-chart">
                {[35, 48, 42, 66, 73, 84, 96].map((height, index) => (
                  <span className={shimmer} key={index} style={{ height: `${height}%`, flex: 1, borderRadius: "8px 8px 2px 2px" }} />
                ))}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <Bar width="100px" height={9} />
                <Bar width="126px" height={9} />
              </div>
            </div>
          </div>
        </section>

        <section className="skeleton-section skeleton-section-soft">
          <div className="skeleton-shell">
            <div className="skeleton-heading">
              <Bar width="96px" height={10} />
              <div style={{ marginTop: 13 }}><Bar width="330px" height={26} radius={7} /></div>
              <div style={{ marginTop: 11 }}><Bar width="420px" height={11} /></div>
            </div>
            <div className="skeleton-cards">
              {[1, 2, 3, 4].map((item) => (
                <article className="skeleton-card" key={item}>
                  <Bar width="40px" height={40} radius={12} />
                  <div style={{ marginTop: 18 }}><Bar width="118px" height={12} /></div>
                  <div style={{ marginTop: 9 }}><Bar width="100%" height={9} /></div>
                  <div style={{ marginTop: 6 }}><Bar width="84%" height={9} /></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="skeleton-shell skeleton-section">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 28, alignItems: "end" }}>
            <div className="skeleton-heading">
              <Bar width="104px" height={10} />
              <div style={{ marginTop: 13 }}><Bar width="310px" height={26} radius={7} /></div>
            </div>
            <Bar width="270px" height={10} />
          </div>
          <div className="skeleton-cards skeleton-cards-3">
            {[1, 2, 3].map((item) => (
              <article className="skeleton-card" key={item}>
                <Bar width="40px" height={40} radius={12} />
                <div style={{ marginTop: 18 }}><Bar width="136px" height={12} /></div>
                <div style={{ marginTop: 9 }}><Bar width="100%" height={9} /></div>
                <div style={{ marginTop: 6 }}><Bar width="78%" height={9} /></div>
              </article>
            ))}
          </div>
        </section>

        <section className="skeleton-section skeleton-section-soft">
          <div className="skeleton-shell">
            <div style={{ textAlign: "center" }}>
              <Bar width="108px" height={10} />
              <div style={{ margin: "13px auto 0" }}><Bar width="270px" height={26} radius={7} /></div>
              <div style={{ margin: "11px auto 0" }}><Bar width="390px" height={10} /></div>
            </div>
            <div className="skeleton-cards skeleton-cards-3 skeleton-plans">
              {[1, 2, 3].map((item) => (
                <article className="skeleton-card" key={item}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <Bar width="64px" height={9} />
                    <Bar width="58px" height={9} />
                  </div>
                  <div style={{ marginTop: 14 }}><Bar width="132px" height={15} /></div>
                  <div style={{ marginTop: 14 }}><Bar width="104px" height={28} radius={7} /></div>
                  <div style={{ marginTop: 9 }}><Bar width="150px" height={9} /></div>
                </article>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 28 }}>
              <Button width="166px" />
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className="skeleton-shell skeleton-footer">
          <Bar width="150px" height={30} radius={8} />
          <div style={{ display: "flex", gap: 20 }}>
            <Bar width="46px" height={9} />
            <Bar width="52px" height={9} />
            <Bar width="60px" height={9} />
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AppLoadingSkeleton() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const waitForStyles = async () => {
      const stylesheets = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'));
      await Promise.all(
        stylesheets.map(
          (link) =>
            new Promise<void>((resolve) => {
              if (link.sheet) {
                resolve();
                return;
              }
              const done = () => resolve();
              link.addEventListener("load", done, { once: true });
              link.addEventListener("error", done, { once: true });
              window.setTimeout(resolve, 3000);
            }),
        ),
      );

      if (document.fonts?.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
        ]);
      }

      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );

      if (!cancelled) setReady(true);
    };

    void waitForStyles();

    return () => {
      cancelled = true;
    };
  }, []);

  if (ready) return null;

  return (
    <div
      data-app-loading-skeleton
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        overflowY: "auto",
        background: "#fff",
      }}
    >
      <LandingSkeleton />
    </div>
  );
}
