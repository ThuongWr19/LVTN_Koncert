import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { store } from "./store/store.js";
import App from "./App.jsx";
import "./index.css";
import { Buffer } from "buffer";

window.global = window.global || window;
window.Buffer = window.Buffer || Buffer;
window.buffer = window.buffer || Buffer;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
);
