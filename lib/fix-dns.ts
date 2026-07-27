import dns from "node:dns";
import { promisify } from "node:util";

const PUBLIC_DNS = ["8.8.8.8", "1.1.1.1"];

let applied = false;

/**
 * No Windows, o Node muitas vezes aponta para um DNS local (127.0.0.1)
 * que recusa consultas SRV/A do MongoDB Atlas. Forçamos resolvers públicos
 * e fazemos o lookup via resolve4/resolve6 (que respeitam setServers).
 */
export function fixDnsForMongo() {
  if (applied || typeof window !== "undefined") {
    return;
  }

  dns.setServers(PUBLIC_DNS);

  // Override tipado de forma frouxa: as assinaturas overload de dns.lookup
  // variam entre versões dos @types/node.
  dns.lookup = ((
    hostname: string,
    options?: unknown,
    callback?: unknown,
  ) => {
    let opts: { family?: number | 0; all?: boolean } = {};
    let cb: ((...args: unknown[]) => void) | undefined;

    if (typeof options === "function") {
      cb = options as (...args: unknown[]) => void;
    } else if (typeof options === "number") {
      opts = { family: options };
      cb = callback as (...args: unknown[]) => void;
    } else {
      opts = (options as { family?: number | 0; all?: boolean }) ?? {};
      cb = callback as (...args: unknown[]) => void;
    }

    const family = opts.family === 6 ? 6 : 4;
    const resolver = family === 6 ? dns.resolve6 : dns.resolve4;

    resolver(hostname, (err, addresses) => {
      if (!cb) return;

      if (err || !addresses.length) {
        if (family === 4) {
          dns.resolve6(hostname, (err6, addresses6) => {
            if (err6 || !addresses6.length) {
              cb(err ?? err6 ?? new Error("DNS failed"));
              return;
            }
            if (opts.all) {
              cb(
                null,
                addresses6.map((address) => ({ address, family: 6 })),
              );
              return;
            }
            cb(null, addresses6[0], 6);
          });
          return;
        }

        cb(err ?? new Error("DNS failed"));
        return;
      }

      if (opts.all) {
        cb(
          null,
          addresses.map((address) => ({ address, family })),
        );
        return;
      }

      cb(null, addresses[0], family);
    });
  }) as typeof dns.lookup;

  applied = true;
}

async function resolveViaDoh(name: string, type: "SRV" | "TXT") {
  const url = `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`DoH falhou (${res.status}) para ${name}`);
  }
  const data = (await res.json()) as {
    Answer?: Array<{ data: string }>;
  };
  return data.Answer?.map((item) => item.data) ?? [];
}

/**
 * Converte mongodb+srv:// em mongodb:// sem usar querySrv do sistema,
 * que está quebrado quando o DNS local é 127.0.0.1.
 */
export async function toDirectMongoUrl(uri: string): Promise<string> {
  if (!uri.startsWith("mongodb+srv://")) {
    return uri;
  }

  fixDnsForMongo();

  const parsed = new URL(uri);
  const host = parsed.hostname;
  const protocolHost = `_mongodb._tcp.${host}`;

  let srvRecords: Array<{ name: string; port: number }>;
  let txtParams = "";

  try {
    const resolver = new dns.Resolver();
    resolver.setServers(PUBLIC_DNS);
    const resolveSrv = promisify(resolver.resolveSrv.bind(resolver));
    const resolveTxt = promisify(resolver.resolveTxt.bind(resolver));

    const srvs = await resolveSrv(protocolHost);
    srvRecords = srvs.map((r) => ({ name: r.name, port: r.port }));

    try {
      const txts = await resolveTxt(host);
      txtParams = txts.flat().join("");
    } catch {
      txtParams = "";
    }
  } catch {
    // Fallback: DNS over HTTPS (não depende do DNS local do Windows)
    const [srvAnswers, txtAnswers] = await Promise.all([
      resolveViaDoh(protocolHost, "SRV"),
      resolveViaDoh(host, "TXT"),
    ]);

    srvRecords = srvAnswers.map((row) => {
      // "0 0 27017 host.mongodb.net."
      const parts = row.trim().split(/\s+/);
      const port = Number(parts[2] ?? 27017);
      const name = (parts[3] ?? "").replace(/\.$/, "");
      return { name, port };
    });

    txtParams = (txtAnswers[0] ?? "").replace(/^"|"$/g, "");
  }

  if (!srvRecords.length) {
    throw new Error("Não foi possível resolver os hosts do MongoDB Atlas.");
  }

  const auth =
    parsed.username || parsed.password
      ? `${decodeURIComponent(parsed.username)}:${decodeURIComponent(parsed.password)}@`
      : "";

  const hosts = srvRecords
    .map((r) => `${r.name}:${r.port || 27017}`)
    .join(",");

  const search = new URLSearchParams(parsed.search);
  search.delete("ssl");
  if (txtParams) {
    for (const pair of txtParams.split("&")) {
      const [key, value] = pair.split("=");
      if (key && value && !search.has(key)) {
        search.set(key, value);
      }
    }
  }
  if (!search.has("ssl") && !search.has("tls")) {
    search.set("tls", "true");
  }

  const qs = search.toString();
  return `mongodb://${auth}${hosts}${parsed.pathname || "/"}${qs ? `?${qs}` : ""}`;
}
