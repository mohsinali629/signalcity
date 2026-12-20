# Signal City · Networking lab worksheets

Use **Network lab** to select a lesson and **Scenario settings** to change its starting condition. Open **Event trace → Expand** to filter by protocol, inspect one event, or export the run.

## S02 · Local or remote?

**Goal.** Explain what Wi-Fi association, an IPv4 lease and a working default gateway each provide.

1. Join West Homes. Pause after authentication. Record the first event that supplies a usable address. Write down the mask, gateway, DNS server and lease lifetime.
2. Predict the ARP target for the printer and for a campus request. Check both predictions against the trace.
3. Compare the printer and campus outcomes with the incorrect gateway. Replay the repair. Repeat on the campus guest subnet and record what changes.

| Evidence | Prediction | Observation |
| --- | --- | --- |
| Printer ARP target | | |
| Remote request ARP target | | |
| Incorrect gateway, local delivery | | |
| Incorrect gateway, remote delivery | | |

## S03 · Two crossings

**Goal.** Predict the next hop after a fibre cut, and identify when forwarding becomes possible again.

1. Start with both spans available. Inspect the copper and optical sections. Record the chosen prefix, outbound next hop and total route cost at R1.
2. Cut the bridge fibre. Distinguish interface failure, in-flight loss, the routing update and route installation using the event IDs.
3. Predict R1’s decision with the bridge down, both crossings down and both restored. Inspect each outcome in Topology. Repeat with the bridge initially unavailable.

| Span state | Installed next hop | Cost | Delivery outcome |
| --- | --- | --- | --- |
| Both available | | | |
| Bridge down | | | |
| Both down | | | |
| Restored | | | |

## S04 · Address family and transport

**Goal.** Separate changes due to addressing from changes due to transport.

1. Compare IPv4/TCP with IPv6/TCP using the same query. Inspect the DNS record type, local neighbour discovery, source address and TTL or Hop Limit at R2.
2. Keep IPv6 and the query fixed. Compare TCP/HTTP/2 with QUIC/HTTP/3. Record the handshake and application protocol for each.
3. Drop the results packet with both 1,200-byte responses in flight. When can the map be delivered? Compare delivered bytes after recovery.

| Profile | DNS type | Transport handshake | Map release |
| --- | --- | --- | --- |
| IPv4 / HTTP/2 | | | |
| IPv6 / HTTP/2 | | | |
| IPv6 / HTTP/3 | | | |

## Instructor key

- **S02.** DHCP Acknowledge completes the lease. For West Homes the client receives 192.168.10.20/24, gateway 192.168.10.1, DNS 198.51.100.53 and 3,600 seconds. ARP targets .30 for the printer and .1 for remote delivery. An unusable gateway breaks only the remote test. The guest profile uses 192.168.20.0/24.
- **S03.** R1 selects 10.0.0.2 at cost 20. After convergence it selects 10.0.0.10 at cost 40. Both paths have two transit links. With both crossings down the service prefix is withdrawn. Restoring both reinstalls the lower-cost bridge path. Costs are configured metrics, and the event clock is illustrative.
- **S04.** IPv4 uses A and ARP with home translation. IPv6 uses AAAA and ICMPv6 neighbour discovery, preserving the global source across routers. Both TCP profiles use a new TCP connection followed by TLS. QUIC uses UDP and carries the TLS handshake. A complete independent map stream can be delivered before the missing results bytes are recovered in QUIC. TCP releases the later bytes after the gap closes. Each profile ultimately delivers 2,400 example bytes. The examples assume independent stream data and no blocking header dependency.

