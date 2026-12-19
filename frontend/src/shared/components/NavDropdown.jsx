import React, { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
export function NavDropdown({ active, close, id, label, children }) {
  const [open, set] = useState(false);
  const root = useRef(null),
    trigger = useRef(null);
  useEffect(() => {
    function dismiss(e) {
      if (!root.current?.contains(e.target)) set(false);
    }
    function reset() {
      set(false);
    }
    document.addEventListener("pointerdown", dismiss);
    window.addEventListener("hashchange", reset);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("hashchange", reset);
    };
  }, []);
  return (
    <div
      ref={root}
      className="nav-dropdown"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set(false);
      }}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.stopPropagation();
          set(false);
          trigger.current.focus();
        }
      }}
    >
      <button
        ref={trigger}
        className={active ? "active" : ""}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => set(!open)}
      >
        {label} <ChevronDown size={15} />
      </button>
      <div
        id={id}
        className="nav-options"
        onClick={() => {
          set(false);
          close();
        }}
        hidden={!open}
      >
        {children}
      </div>
    </div>
  );
}
