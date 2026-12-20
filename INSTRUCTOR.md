# Release A classroom activity

## Follow a search across the river

**Objective.** Identify the first local delivery target, explain one router’s exact decision and predict the effect of warming only DNS.

**Setup.** Open S01 in Step by step mode with Cold start selected. The laptop is already on Wi-Fi. Its IPv4 address is 192.168.10.20/24, the gateway is 192.168.10.1 and the resolver is 198.51.100.53. All hosts are simulated.

```text
Laptop — Access point — Switch — Gateway — Optical terminal — R1 — R2 — R3 — Service
                                                              |
                                                          DNS resolver
```

1. Before running the search, predict which IPv4 address Amina’s laptop will resolve with ARP. Run through step 03. Record the target and the reason.
2. In step 08 select R2. Record its incoming and outgoing TTL, the matching route and the next hop. Replay the step with follow disabled.
3. Finish the search. Record one result and the number of received application bytes. Repeat with only browser DNS warm. Identify the earliest changed event and determine whether a new TCP connection still occurs.
4. Select DNS failure. Explain where the run stops. Repair and restart. Try a search such as `qzzxv` and compare the outcome.
5. For extra practice, select Drop one segment and inspect the retransmission and acknowledgement. Compare the final result with the baseline.

| Evidence | Prediction | Observation | Explanation |
| --- | --- | --- | --- |
| Local ARP target | | | |
| R2 next hop and TTL | | | |
| Warm DNS and TCP | | | |
| Lookup failure versus no matches | | | |

## Instructor key

1. ARP resolves 192.168.10.1, the on-link gateway. The resolver lies outside the local /24. The eventual remote destination stays in the IPv4 header.
2. The destination 203.0.113.80 matches 203.0.113.0/24. R2 forwards on east0 to 10.0.0.6, replacing the Ethernet envelope and reducing TTL from 62 to 61. IP TTL counts routed hops in this example. A DNS record’s lifetime is in seconds.
3. The warm browser cache supplies the address in step 02. Resolver requests and referrals disappear. The gateway still creates a fresh TCP mapping, the service ranks the query and the browser receives the response.
4. A name-resolution timeout prevents the browser from reaching the service. An empty result page follows a successful connection, protected request and service response.
5. One segment is dropped and retransmitted in the loss branch. The reconstructed byte stream and displayed results match the baseline.

## Beginner observation script

Give a first-time learner the baseline with the camera in overview. Ask them to start the search, find the local gateway, freeze the camera, explain the R2 decision and demonstrate a warm repeat without prompting. Record where they hesitate or confuse address lifetimes, hop limits or local and remote delivery. Repeat on the classroom projector and with a touch device. Human classroom validation is pending.

## Voice calls · Instructor activity

**S05 · Circuit reservation.** Lift the handset, dial 204, and identify the event that allocates slot 7. Predict whether silence frees that slot. Follow the answer and release events. Repeat with the called line busy and all trunks occupied. Record the failure cause and the final slot state.

**S06 · Packet playout.** Compare the two variable-delay settings with identical arrivals. Record the 45 ms arrival delay and whether the packet meets a 20 ms or 60 ms playout deadline. Derive 50 packets/s from 20 ms packetisation. With 160 payload bytes and 40 header bytes per packet, each direction consumes 80 kbit/s before link overhead.

**S07 · Interworking.** Open Topology. Identify the call-control function translating SIP and ISUP, and the media gateway converting RTP to the circuit slot. Run an available line, a signalling failure and an interrupted media path. Record the first divergent event, whether the line rang, whether speech was delivered and which release messages cleaned up the call.

**Answer key.** Slot 7 remains reserved after answer until release, including silent intervals. The busy-line case may allocate a circuit before receiving the busy indication; trunk exhaustion cannot allocate one. A 45 ms delayed packet misses the 20 ms deadline but fits the 60 ms buffer, which increases conversational delay. A signalling failure prevents normal setup. A media interruption after answer preserves the established call-control dialog while speech is silent. Hang-up closes the dialog and frees any reserved slot.
