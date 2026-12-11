declare const t: (key: string) => string;
declare const count: number;

export const Summary = () => (
  <section className="summary" aria-labelledby="summary-title">
    <h2 id="summary-title">{t("summary.title")}</h2>
    <p>
      {count} · {t("summary.travelers")}
    </p>
    <button type="button">{t("button.continue")}</button>
  </section>
);
