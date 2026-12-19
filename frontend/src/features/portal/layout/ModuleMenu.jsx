import React from "react";
import "./module-menu.css";

export default function ModuleMenu({ children, staff = false }) {
  return staff ? children : <div className="module-list">{children}</div>;
}
