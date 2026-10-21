import Valkey from "iovalkey";
var valkey = new Valkey("redis://localhost:6379");
valkey.on("connect", () => console.log("⚡ Valkey connected successfully via Bun!"));
valkey.on("error", (err) => console.error("❌ Valkey connection error:", err));
//#endregion
export { valkey as t };
