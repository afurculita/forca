import { isIP } from 'node:net';

const canonical = (value) => Array.isArray(value) ? `[${value.map(canonical).join(',')}]` : value && typeof value === 'object' ? `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}` : JSON.stringify(value);

function names(constants, key) {
  const values = constants?.[key]; if (!values || typeof values !== 'object') throw new Error('netlog-constants-missing');
  const out = new Map(); for (const [left, right] of Object.entries(values)) /^\d+$/.test(left) && typeof right === 'string' ? out.set(Number(left), right) : Number.isSafeInteger(right) && out.set(right, left); return out;
}
function host(value) { if (typeof value !== 'string') return undefined; try { return new URL(value).hostname.toLowerCase(); } catch { return value.toLowerCase().replace(/\.$/, ''); } }
function endpoint(value, scheme) { if (typeof value !== 'string' || /\s/.test(value)) throw new Error('network-destination-malformed'); const match = /^(?:\[([^\]]+)\]|([^:]+))(?::(\d+))?$/.exec(value); if (!match) throw new Error('network-destination-malformed'); const name = (match[1] ?? match[2]).toLowerCase(); return { host: name, destination: `${scheme}://${name.includes(':') ? `[${name}]` : name}${match[3] ? `:${match[3]}` : ''}` }; }
function observed(event, type) {
  const params = event?.params; if (!params || typeof params !== 'object') return undefined;
  if (typeof params.url === 'string') { if (params.url.startsWith('dunton://')) return undefined; try { const url = new URL(params.url); if (!['http:', 'https:'].includes(url.protocol)) return undefined; return { host: url.hostname.toLowerCase(), destination: url.href }; } catch { throw new Error('network-destination-malformed'); } }
  if (typeof params.address === 'string') return endpoint(params.address, type.includes('UDP') ? 'udp' : 'tcp');
  const name = host(params.host ?? params.hostname ?? params.qname); if (name) return { host: name, destination: `http://${name}/` };
}
function collectAddresses(value, output = new Set()) { if (typeof value === 'string') { let candidate = value; if (candidate.startsWith('[')) candidate = candidate.slice(1, candidate.indexOf(']')); else if (!isIP(candidate) && /^\d+(?:\.\d+){3}:\d+$/.test(candidate)) candidate = candidate.slice(0, candidate.lastIndexOf(':')); if (isIP(candidate)) output.add(candidate.toLowerCase()); } else if (Array.isArray(value)) for (const item of value) collectAddresses(item, output); else if (value && typeof value === 'object') for (const item of Object.values(value)) collectAddresses(item, output); return output; }
const sourceKey = (source) => source && Number.isSafeInteger(source.type) && Number.isSafeInteger(source.id) ? `${source.type}:${source.id}` : undefined;

export function analyzeNetLog(input, phase) {
  let value; try { value = typeof input === 'string' || Buffer.isBuffer(input) ? JSON.parse(input.toString()) : input; } catch { throw new Error('netlog-invalid-json'); }
  if (!Array.isArray(value?.events)) throw new Error('netlog-events-missing');
  const eventNames = names(value.constants, 'logEventTypes'), sourceNames = names(value.constants, 'logSourceType');
  const typed = value.events.map((event, index) => ({ event, index, type: eventNames.get(event?.type), sourceType: sourceNames.get(event?.source?.type) }));
  if (typed.some((row) => !row.type)) throw new Error('netlog-event-type-unknown');
  const anchors = typed.filter(({ event, type }) => type === 'URL_REQUEST_START_JOB' && event.params?.url === 'https://example.com/');
  if (phase === 'same-profile-relaunch' && anchors.length !== 1) throw new Error('network-navigation-anchor-ambiguous');
  if (phase === 'initial' && anchors.length) throw new Error('network-initial-navigation-unexpected');
  const graph = new Map(), direct = new Set();
  for (const { event } of typed) { const from = sourceKey(event.source), to = sourceKey(event.params?.source_dependency); if (!from || !to) continue; graph.set(from, [...(graph.get(from) ?? []), to]); graph.set(to, [...(graph.get(to) ?? []), from]); direct.add(`${from}>${to}`); direct.add(`${to}>${from}`); }
  const reachable = new Set(), queue = []; if (anchors[0]) { reachable.add(sourceKey(anchors[0].event.source)); queue.push(sourceKey(anchors[0].event.source)); }
  while (queue.length) for (const next of graph.get(queue.shift()) ?? []) if (!reachable.has(next)) { reachable.add(next); queue.push(next); }
  if (anchors[0]) for (const required of ['URL_REQUEST', 'HTTP_STREAM_JOB', 'SSL_CONNECT_JOB', 'HOST_RESOLVER', 'DNS_TRANSACTION', 'SOCKET']) if (![...reachable].some((key) => sourceNames.get(Number(key.split(':')[0]))?.includes(required))) throw new Error(`network-path-broken:${required}`);
  const dnsAddresses = new Set();
  for (const { event, sourceType } of typed) if (reachable.has(sourceKey(event.source)) && /(?:HOST_RESOLVER|DNS_TRANSACTION)/.test(sourceType ?? '')) { const domain = host(event.params?.host ?? event.params?.domain_name ?? event.params?.hostname ?? event.params?.qname); if (domain && domain !== 'example.com') throw new Error('network-dns-domain-mismatch'); collectAddresses(event.params?.results ?? event.params?.addresses, dnsAddresses); }
  const rows = [], seen = new Map();
  for (const row of typed) {
    const found = observed(row.event, row.type); if (!found) continue;
    const cert = /(?:CERT|OCSP|CRL|REVOCATION)/i.test(row.type), certificateFetch = /(?:OCSP|CRL|REVOCATION|CERT.*FETCH)/i.test(row.type) || cert && (typeof row.event.params?.url === 'string' || typeof row.event.params?.address === 'string'), bound = reachable.has(sourceKey(row.event.source));
    let classification, destination = found.destination, purpose;
    if (cert && !certificateFetch) continue;
    if (certificateFetch) { classification = 'certificate-or-revocation'; destination = destination.replace(/^http:/, 'https:'); purpose = /(?:OCSP|CRL|REVOCATION)/i.test(row.type) ? 'revocation' : 'certificate'; }
    else if (!bound) throw new Error(`network-destination-unbound:${destination}`);
    else if (found.host === 'example.com') { classification = 'user-navigation'; destination = 'https://example.com/'; }
    else if (row.type.includes('UDP') && row.sourceType?.includes('UDP_SOCKET') && [...graph.get(sourceKey(row.event.source)) ?? []].some((key) => sourceNames.get(Number(key.split(':')[0]))?.includes('DNS_TRANSACTION'))) classification = 'user-navigation';
    else if (row.type.includes('TCP') && /:443$/.test(destination) && dnsAddresses.has(found.host)) classification = 'user-navigation';
    else throw new Error(`network-destination-unclassified:${destination}`);
    const output = { phase, type: row.type, source: { type: row.sourceType, id: row.event.source.id }, destination, classification, ...(purpose ? { observed_hostname_or_ip: found.host, purpose } : {}), event_index: row.index, event: row.event, canonical_event: canonical(row.event) };
    if (!['loopback-test-fixture', 'user-navigation', 'certificate-or-revocation'].includes(classification)) throw new Error('network-classification-outside-contract');
    const prior = seen.get(destination); if (prior) { if (prior.classification !== classification) throw new Error('network-destination-classification-conflict'); continue; } seen.set(destination, output); rows.push(output);
  }
  return rows;
}
