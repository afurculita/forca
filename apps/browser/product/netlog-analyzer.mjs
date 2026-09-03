import { isIP } from 'node:net';

const canonical = (value) => Array.isArray(value) ? `[${value.map(canonical).join(',')}]` : value && typeof value === 'object' ? `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}` : JSON.stringify(value);
const genericTcpEdgeTypes = new Set(['TRANSPORT_CONNECT_JOB_CONNECT_ATTEMPT', 'TCP_CONNECT_JOB_CONNECTOR_CONNECT_START']);

function names(constants, key) {
  const values = constants?.[key]; if (!values || typeof values !== 'object') throw new Error('netlog-constants-missing');
  const out = new Map(); for (const [left, right] of Object.entries(values)) /^\d+$/.test(left) && typeof right === 'string' ? out.set(Number(left), right) : Number.isSafeInteger(right) && out.set(right, left); return out;
}
function host(value) { if (typeof value !== 'string' || value === '(probe)') return undefined; try { return new URL(value).hostname.toLowerCase(); } catch { return value.toLowerCase().replace(/\.$/, ''); } }
function dnsName(value) {
  if (typeof value !== 'string' || !value || value.length > 254) return undefined;
  const normalized = (value.endsWith('.') ? value.slice(0, -1) : value).toLowerCase();
  if (!normalized || normalized.length > 253) return undefined;
  const labels = normalized.split('.');
  if (labels.some((label) => !label || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label))) return undefined;
  return normalized;
}
function dnsQueryHost(params) {
  if (!params || typeof params !== 'object' || Array.isArray(params)) return undefined;
  const hosts = [];
  if (params.hostname !== undefined) hosts.push(host(params.hostname));
  if (params.qname !== undefined) hosts.push(dnsName(params.qname));
  return hosts.every((value) => value && value === hosts[0]) ? hosts[0] : undefined;
}
function dnsCacheDomain(results) {
  if (!results || typeof results !== 'object' || Array.isArray(results) || results.aliases === undefined) return undefined;
  if (!Array.isArray(results.aliases) || results.aliases.some((value) => typeof value !== 'string')) throw new Error('network-dns-domain-ambiguous');
  if (!results.aliases.length) return undefined;
  const aliases = results.aliases.map(dnsName);
  if (!aliases.every((value) => value && value === aliases[0])) throw new Error('network-dns-domain-ambiguous');
  if (results.canonical_names !== undefined) {
    if (!Array.isArray(results.canonical_names) || results.canonical_names.some((value) => typeof value !== 'string')) throw new Error('network-dns-domain-ambiguous');
    const canonicalNames = results.canonical_names.map(dnsName);
    if (!canonicalNames.every((value) => value && value === aliases[0])) throw new Error('network-dns-domain-ambiguous');
  }
  return aliases[0];
}
function endpoint(value, scheme) { if (typeof value !== 'string' || /\s/.test(value)) throw new Error('network-destination-malformed'); const match = /^(?:\[([^\]]+)\]|([^:]+))(?::(\d+))?$/.exec(value); if (!match) throw new Error('network-destination-malformed'); const name = (match[1] ?? match[2]).toLowerCase(); return { host: name, destination: `${scheme}://${name.includes(':') ? `[${name}]` : name}${match[3] ? `:${match[3]}` : ''}` }; }
function observed(event, type, sourceType, genericTcp) {
  const params = event?.params; if (!params || typeof params !== 'object') return undefined;
  const address = typeof params.address === 'string' ? params.address : params.remote_address;
  if (typeof address === 'string') {
    if (type === 'UDP_LOCAL_ADDRESS') return undefined;
    const scheme = type === 'UDP_CONNECT' && sourceType === 'UDP_SOCKET' ? 'udp'
      : type === 'SOCKET_CONNECT' && sourceType === 'UDP_CLIENT_SOCKET' ? 'udp'
        : ['UDP_BYTES_RECEIVED', 'UDP_BYTES_SENT'].includes(type) && sourceType === 'UDP_SOCKET' ? 'udp'
          : type === 'TCP_CONNECT_ATTEMPT' && sourceType === 'SOCKET' ? 'tcp'
            : type === 'TCP_CONNECT' && sourceType === 'SOCKET' && typeof params.remote_address === 'string' ? 'tcp'
              : genericTcpEdgeTypes.has(type) && sourceType === 'SSL_CONNECT_JOB' ? genericTcp ? 'tcp' : undefined
                : null;
    if (scheme === null) throw new Error(`network-address-event-unclassified:${type}:${sourceType ?? `source-${event.source?.type ?? 'unknown'}`}:${event.source?.id ?? 'unknown'}`);
    if (!scheme) throw new Error(`network-transport-unclassified:${type}:${sourceType ?? `source-${event.source?.type ?? 'unknown'}`}:${event.source?.id ?? 'unknown'}`);
    return endpoint(address, scheme);
  }
  if (typeof params.url === 'string') { if (params.url === '' || params.url.startsWith('dunton://')) return undefined; try { const url = new URL(params.url); if (!['http:', 'https:'].includes(url.protocol)) return undefined; return { host: url.hostname.toLowerCase(), destination: url.href }; } catch { throw new Error('network-destination-malformed'); } }
}
function collectAddresses(value, output = new Set()) { if (typeof value === 'string') { let candidate = value; if (candidate.startsWith('[')) candidate = candidate.slice(1, candidate.indexOf(']')); else if (!isIP(candidate) && /^\d+(?:\.\d+){3}:\d+$/.test(candidate)) candidate = candidate.slice(0, candidate.lastIndexOf(':')); if (isIP(candidate)) output.add(candidate.toLowerCase()); } else if (Array.isArray(value)) for (const item of value) collectAddresses(item, output); else if (value && typeof value === 'object') for (const item of Object.values(value)) collectAddresses(item, output); return output; }
const sourceKey = (source) => source && Number.isSafeInteger(source.type) && Number.isSafeInteger(source.id) ? `${source.type}:${source.id}` : undefined;

export function analyzeNetLog(input, phase) {
  let value; try { value = typeof input === 'string' || Buffer.isBuffer(input) ? JSON.parse(input.toString()) : input; } catch { throw new Error('netlog-invalid-json'); }
  if (!Array.isArray(value?.events)) throw new Error('netlog-events-missing');
  const eventNames = names(value.constants, 'logEventTypes'), sourceNames = names(value.constants, 'logSourceType');
  const typed = value.events.map((event, index) => ({ event, index, type: eventNames.get(event?.type), sourceType: sourceNames.get(event?.source?.type) }));
  if (typed.some((row) => !row.type)) throw new Error('netlog-event-type-unknown');
  const anchors = typed.filter(({ event, type, sourceType }) => type === 'URL_REQUEST_START_JOB' && sourceType === 'URL_REQUEST' && event.params?.url === 'https://example.com/');
  if (phase === 'same-profile-relaunch' && anchors.length !== 1) throw new Error('network-navigation-anchor-ambiguous');
  if (phase === 'initial' && anchors.length) throw new Error('network-initial-navigation-unexpected');
  const graph = new Map(), trustedHttpsGraph = new Map();
  for (const { event, type, sourceType } of typed) { const from = sourceKey(event.source), to = sourceKey(event.params?.source_dependency); if (!from || !to) continue; graph.set(from, [...(graph.get(from) ?? []), to]); const dependencyType = sourceNames.get(event.params.source_dependency.type), trusted = type === 'HTTP_STREAM_REQUEST_BOUND_TO_JOB' && sourceType === 'URL_REQUEST' && dependencyType === 'HTTP_STREAM_JOB' || type === 'SOCKET_POOL_BOUND_TO_CONNECT_JOB' && sourceType === 'HTTP_STREAM_JOB' && dependencyType === 'SSL_CONNECT_JOB' || genericTcpEdgeTypes.has(type) && sourceType === 'SSL_CONNECT_JOB' && dependencyType === 'SOCKET'; if (trusted) trustedHttpsGraph.set(from, [...(trustedHttpsGraph.get(from) ?? []), to]); }
  const reachable = new Set(), queue = []; if (anchors[0]) { reachable.add(sourceKey(anchors[0].event.source)); queue.push(sourceKey(anchors[0].event.source)); }
  while (queue.length) for (const next of graph.get(queue.shift()) ?? []) if (!reachable.has(next)) { reachable.add(next); queue.push(next); }
  const dependsOn = (parent, target) => { const visited = new Set([parent]), pending = [parent]; while (pending.length) for (const next of graph.get(pending.shift()) ?? []) { if (next === target) return true; if (!visited.has(next)) { visited.add(next); pending.push(next); } } return false; };
  const hasSourceType = (key, expected) => sourceNames.get(Number(key?.split(':')[0])) === expected;
  const anchorKey = sourceKey(anchors[0]?.event.source), chains = [];
  for (const http of trustedHttpsGraph.get(anchorKey) ?? []) if (hasSourceType(http, 'HTTP_STREAM_JOB')) for (const ssl of trustedHttpsGraph.get(http) ?? []) if (hasSourceType(ssl, 'SSL_CONNECT_JOB')) for (const socket of trustedHttpsGraph.get(ssl) ?? []) if (hasSourceType(socket, 'SOCKET')) chains.push({ http, ssl, socket });
  const provenSslJobs = new Set(), sslAddresses = new Map();
  for (const { event, type, sourceType } of typed) if (sourceType === 'SSL_CONNECT_JOB' && chains.some((chain) => chain.ssl === sourceKey(event.source))) { const key = sourceKey(event.source); if (type === 'HOST_RESOLVER_MANAGER_REQUEST') { const domain = host(event.params?.host); if (domain && domain !== 'example.com') throw new Error('network-dns-domain-mismatch'); if (domain === 'example.com') provenSslJobs.add(key); } else if (type === 'HOST_RESOLVER_MANAGER_CACHE_HIT') { const addresses = sslAddresses.get(key) ?? new Set(); collectAddresses(event.params?.results, addresses); sslAddresses.set(key, addresses); const domain = dnsCacheDomain(event.params?.results); if (domain && domain !== 'example.com') throw new Error('network-dns-domain-mismatch'); if (domain === 'example.com') provenSslJobs.add(key); } }
  const navigationDnsTransactions = new Set();
  for (const { event, type, sourceType } of typed) { const key = sourceKey(event.source); if (type === 'DNS_TRANSACTION_QUERY' && sourceType === 'DNS_TRANSACTION' && key && dnsQueryHost(event.params) === 'example.com') navigationDnsTransactions.add(key); }
  const pairedGenericTcp = new Set();
  for (const row of typed) if (genericTcpEdgeTypes.has(row.type) && row.sourceType === 'SSL_CONNECT_JOB' && typeof row.event.params?.address === 'string') { const socket = sourceKey(row.event.params.source_dependency); if (hasSourceType(socket, 'SOCKET') && typed.some((candidate) => candidate.type === 'TCP_CONNECT_ATTEMPT' && candidate.sourceType === 'SOCKET' && sourceKey(candidate.event.source) === socket && candidate.event.params?.address === row.event.params.address)) pairedGenericTcp.add(row.index); }
  const rows = [], seen = new Map();
  for (const row of typed) {
    const found = observed(row.event, row.type, row.sourceType, pairedGenericTcp.has(row.index)); if (!found) continue;
    const cert = /(?:CERT|OCSP|CRL|REVOCATION)/i.test(row.type), certificateFetch = /(?:OCSP|CRL|REVOCATION|CERT.*FETCH)/i.test(row.type) || cert && (typeof row.event.params?.url === 'string' || typeof row.event.params?.address === 'string'), bound = reachable.has(sourceKey(row.event.source));
    let classification, destination = found.destination, purpose;
    if (cert && !certificateFetch) continue;
    if (certificateFetch) { classification = 'certificate-or-revocation'; destination = destination.replace(/^http:/, 'https:'); purpose = /(?:OCSP|CRL|REVOCATION)/i.test(row.type) ? 'revocation' : 'certificate'; }
    else if (!bound) throw new Error(`network-destination-unbound:${destination}`);
    else if (found.host === 'example.com') { classification = 'user-navigation'; destination = 'https://example.com/'; }
    else if (destination.startsWith('udp://') && /:53$/.test(destination) && [...graph.keys()].some((parent) => reachable.has(parent) && navigationDnsTransactions.has(parent) && sourceNames.get(Number(parent.split(':')[0]))?.includes('DNS_TRANSACTION') && dependsOn(parent, sourceKey(row.event.source)))) classification = 'user-navigation';
    else if (destination.startsWith('tcp://') && /:443$/.test(destination) && chains.some(({ ssl, socket }) => provenSslJobs.has(ssl) && sslAddresses.get(ssl)?.has(found.host) && (sourceKey(row.event.source) === socket || sourceKey(row.event.source) === ssl && sourceKey(row.event.params?.source_dependency) === socket))) classification = 'user-navigation';
    else throw new Error(`network-destination-unclassified:${destination}`);
    const output = { phase, type: row.type, source: { type: row.sourceType, id: row.event.source.id }, destination, classification, ...(purpose ? { observed_hostname_or_ip: found.host, purpose } : {}), event_index: row.index, event: row.event, canonical_event: canonical(row.event) };
    if (!['loopback-test-fixture', 'user-navigation', 'certificate-or-revocation'].includes(classification)) throw new Error('network-classification-outside-contract');
    const prior = seen.get(destination); if (prior) { if (prior.classification !== classification) throw new Error('network-destination-classification-conflict'); continue; } seen.set(destination, output); rows.push(output);
  }
  if (anchors[0] && !chains.length) { const http = (trustedHttpsGraph.get(anchorKey) ?? []).find((key) => hasSourceType(key, 'HTTP_STREAM_JOB')), ssl = (trustedHttpsGraph.get(http) ?? []).find((key) => hasSourceType(key, 'SSL_CONNECT_JOB')); throw new Error(`network-path-broken:${!http ? 'HTTP_STREAM_JOB' : !ssl ? 'SSL_CONNECT_JOB' : 'SOCKET'}`); }
  return rows;
}
