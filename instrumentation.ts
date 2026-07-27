export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { fixDnsForMongo } = await import("./lib/fix-dns");
    fixDnsForMongo();
  }
}
