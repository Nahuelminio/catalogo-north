import React from "react";

/** @param {boolean} [compact] Forma de fila, como las tarjetas del catálogo principal. */
function SkeletonCard({ compact = false }) {
  if (compact) {
    return (
      <div className="group-card sk-card sk-compact" aria-hidden="true">
        <div className="sk sk-thumb" />
        <div className="sk-lines">
          <div className="sk" style={{ height: 18, width: "60%" }} />
          <div className="sk" style={{ height: 14, width: "40%" }} />
        </div>
      </div>
    );
  }
  return (
    <div className="group-card sk-card" aria-hidden="true">
      <div className="sk sk-media" />
      <div className="sk" style={{ height: 26, width: "55%" }} />
      <div className="sk" style={{ height: 16, width: "75%" }} />
      <div className="sk" style={{ height: 44 }} />
    </div>
  );
}

export default React.memo(SkeletonCard);
