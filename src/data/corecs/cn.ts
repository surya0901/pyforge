import type { Track } from './types';

const TRACK: Track = {
  id: 'cn',
  name: 'Computer networks',
  short: 'Networks',
  blurb: "How data actually moves: the layer models, TCP and UDP, IP and subnetting, routing, DNS, HTTP, TLS, sockets, and the load balancers, proxies and CDNs in front of real services.",
  lessons: [
    {
      id: "cn-osi",
      title: "The OSI model and the TCP/IP stack",
      minutes: 12,
      body: `The OSI model splits networking into seven layers. Each layer does one job and only talks to the layer right above and right below it. The real internet runs on the TCP/IP stack, but interviewers use OSI as shared vocabulary ("that is a layer 7 load balancer"), so you need both.

Bottom up, a common mnemonic is Please Do Not Throw Sausage Pizza Away (Physical, Data link, Network, Transport, Session, Presentation, Application).

- Layer 1, Physical. Moves raw bits as voltage, light or radio waves. Cables, fiber, connectors, Wi-Fi radios. Devices: hubs and repeaters. PDU: bits.
- Layer 2, Data link. Moves frames between machines on the same local network using MAC addresses (48 bits, burned into the network card). Adds a CRC trailer to catch corrupted frames. Protocols: Ethernet, Wi-Fi (802.11), PPP. Devices: switches, bridges, network cards. PDU: frame.
- Layer 3, Network. Moves packets from the source host to the destination host across many networks, using IP addresses and routing. Protocols: IPv4, IPv6, ICMP. Devices: routers and layer 3 switches. PDU: packet.
- Layer 4, Transport. Delivers data process to process using port numbers. TCP gives a reliable, ordered byte stream. UDP gives fast, best effort datagrams. PDU: segment (TCP) or datagram (UDP).
- Layer 5, Session. Opens, keeps and closes a conversation between two applications (checkpoints, reconnects). In practice this lives inside the app or a library. Examples people cite: RPC sessions, NetBIOS.
- Layer 6, Presentation. How data is represented: character encoding, serialization, compression, encryption. Examples: UTF-8, JPEG, and TLS is often placed here in interviews.
- Layer 7, Application. The protocol the application speaks. HTTP, DNS, SMTP, FTP, SSH, DHCP. PDU: data or message.

ARP is the classic odd one. It maps an IP address (layer 3) to a MAC address (layer 2), so people call it layer 2.5. Saying "it sits between 2 and 3" is a good answer.

Encapsulation is the key idea. On the way down, each layer wraps what it got from above in its own header. On the way up, each layer strips its header and hands the rest upward.

\`\`\`text
HTTP request                         (application data)
[TCP hdr: src port, dst port] + data  -> segment
[IP hdr: src IP, dst IP] + segment    -> packet
[Eth hdr: src MAC, dst MAC] + packet + [CRC]  -> frame
frame -> bits on the wire
\`\`\`

At every router hop the frame is unwrapped and rebuilt with new MAC addresses for the next link, while the IP source and destination stay the same (unless NAT rewrites them). That single fact answers a lot of "what changes in transit" questions.

Hub vs switch vs router, the way an interviewer wants it:

- A hub is layer 1. It copies every bit to every port. One collision domain, no intelligence.
- A switch is layer 2. It learns which MAC lives on which port (the MAC table) and forwards each frame only to the right port. It connects devices inside one network.
- A router is layer 3. It reads the destination IP, looks up its routing table and forwards the packet toward another network. It connects networks, and your home router also does NAT, DHCP and Wi-Fi.

The TCP/IP model has four layers:

- Link (OSI 1 and 2): Ethernet, Wi-Fi, ARP.
- Internet (OSI 3): IP, ICMP.
- Transport (OSI 4): TCP, UDP, QUIC.
- Application (OSI 5, 6 and 7): HTTP, DNS, TLS, SSH.

Some books draw a five layer version that splits Link into Physical and Data link. Either is fine if you name the mapping. The point to land: OSI is a reference model for thinking, TCP/IP is what is actually deployed, and the top three OSI layers collapse into one application layer in TCP/IP.`,
    },
    {
      id: "cn-tcp-udp",
      title: "TCP vs UDP",
      minutes: 10,
      body: `Both live at the transport layer and both use ports to get data to the right process. The difference is how much they promise.

TCP is connection oriented. It sets up a connection first, then guarantees the bytes arrive, arrive in order and arrive once. It also slows down when the receiver or the network is overwhelmed (flow control and congestion control). That costs a handshake, extra headers and some latency.

UDP is connectionless. It wraps your data with ports and a checksum and sends it. No handshake, no retransmission, no ordering, no congestion control. Each send is one datagram, and the receiver either gets the whole datagram or nothing.

The TCP header is at least 20 bytes (up to 60 with options):

- Source port and destination port (16 bits each)
- Sequence number (32 bits): byte offset of the first data byte in this segment
- Acknowledgment number (32 bits): the next byte the sender of this segment expects
- Data offset (header length), flags (SYN, ACK, FIN, RST, PSH, URG), window size (for flow control)
- Checksum, urgent pointer, and options (MSS, window scaling, SACK, timestamps)

The UDP header is exactly 8 bytes: source port, destination port, length, checksum.

\`\`\`text
                 TCP                         UDP
Connection       yes (handshake)             no
Reliability      retransmits lost data       none
Ordering         in order                    any order
Boundaries       byte stream, no boundaries  keeps message boundaries
Flow/congestion  yes                         no
Header           20 to 60 bytes              8 bytes
Broadcast        no                          yes (and multicast)
\`\`\`

When to pick which:

- TCP when every byte matters and order matters: web pages and APIs over HTTP/1.1 and HTTP/2, email (SMTP), SSH, file transfer, database connections.
- UDP when a late packet is useless or the exchange is tiny: live video and voice calls, online games (you want the newest position, not a retransmitted old one), DNS queries, DHCP, NTP, metrics like StatsD.
- UDP as a base for your own protocol. QUIC (which carries HTTP/3) runs over UDP and adds its own reliability, encryption and per stream ordering in user space, so it can evolve faster than kernel TCP.

Why DNS uses UDP: a query and answer each fit in one small packet. A TCP handshake would add a full round trip before the question is even asked. DNS falls back to TCP when the answer is too big for one UDP packet and for zone transfers.

The byte stream gotcha that trips people up in coding rounds: TCP does not preserve message boundaries. If the client calls \`send(b"hello")\` then \`send(b"world")\`, the server might get \`b"helloworld"\` in one \`recv\`, or \`b"hel"\` then \`b"loworld"\`. You need framing on top, usually a length prefix or a delimiter like a newline. UDP does keep boundaries, one \`sendto\` is one datagram.

A good one line summary for an interviewer: TCP trades latency for guarantees, UDP gives you speed and control and makes you handle loss yourself.`,
    },
    {
      id: "cn-handshake",
      title: "TCP connections: handshake, close, TIME_WAIT, SYN flood",
      minutes: 12,
      body: `Opening a connection takes the three way handshake.

\`\`\`text
Client                              Server (LISTEN)
  SYN, seq=x            ------>
                        <------     SYN+ACK, seq=y, ack=x+1
  ACK, ack=y+1          ------>
ESTABLISHED                         ESTABLISHED
\`\`\`

Each side picks a random initial sequence number (ISN). The SYN flag itself uses up one sequence number, which is why the reply acknowledges x+1.

Why three and not two? Both sides must choose an ISN and both must know the other side received it. The client's SYN carries x, the server's SYN+ACK confirms x and carries y, and the final ACK confirms y. With only two messages the server would never know its own ISN arrived, and an old duplicate SYN wandering the network could make the server open a connection nobody wants. Three is the minimum that synchronizes both directions.

Why random ISNs? If they were predictable, an attacker could forge segments that look like they belong to your connection. Random ISNs also make stale segments from an old connection unlikely to land inside a new connection's window.

Closing takes four messages because TCP is full duplex and each direction closes on its own.

\`\`\`text
Active closer (A)                   Passive closer (B)
  FIN                   ------>     (B enters CLOSE_WAIT)
                        <------     ACK
  (A in FIN_WAIT_2, B can still send data: half close)
                        <------     FIN  (B enters LAST_ACK)
  ACK                   ------>
A enters TIME_WAIT, waits 2*MSL     B is CLOSED
\`\`\`

When B has nothing left to send it can merge its ACK and FIN into one segment, so you often see three packets on the wire. The four logical steps are still there.

TIME_WAIT is the state the side that closed first sits in for 2 times the MSL (maximum segment lifetime). Linux uses a fixed 60 seconds. It exists for two reasons:

- If the last ACK is lost, B will resend its FIN. A must still be around to ACK it again, or B would get a reset and treat the close as an error.
- Old delayed segments from this connection must die out before a new connection with the same four tuple (source IP, source port, destination IP, destination port) can start. Otherwise a stale segment could be accepted as new data.

TIME_WAIT is normal, but it causes real problems at scale. A client that opens thousands of short connections to the same server can run out of ephemeral ports, since each closed one holds its port for a minute. The fixes: reuse connections (HTTP keep alive, connection pools), let the client be the side that closes, and on Linux enable \`net.ipv4.tcp_tw_reuse\` for outgoing connections. \`SO_REUSEADDR\` is the different fix for "address already in use" when you restart a server and old sockets on that port are still in TIME_WAIT.

A pile of CLOSE_WAIT sockets is a different story. It means the peer closed and your application never called \`close()\`. That is a bug in your code, usually a leaked connection.

RST is the abrupt way out. A host sends a reset when a segment arrives for a connection it does not know, for example connecting to a port nobody is listening on. "Connection refused" is a RST coming back.

SYN flood is the classic attack on the handshake. The attacker sends a flood of SYNs, often from spoofed addresses, and never sends the final ACK. The server keeps a half open entry for each in its SYN backlog, the backlog fills, and real clients get dropped.

Defenses:

- SYN cookies. The server keeps no state for a SYN. It encodes the connection details and a secret into the ISN it sends back. A real client's ACK carries that value plus one, so the server can rebuild the connection from it. Spoofed SYNs cost the server almost nothing.
- A larger backlog and shorter SYN+ACK retry timeouts.
- Rate limiting, firewalls and upstream DDoS scrubbing (cloud providers, CDNs).`,
    },
    {
      id: "cn-reliability",
      title: "TCP reliability, flow control and congestion control",
      minutes: 14,
      body: `TCP builds a reliable stream on top of IP, which happily drops, duplicates and reorders packets. Four tools do the work: sequence numbers, acknowledgments, retransmission and windows.

Sequence numbers count bytes, not segments. If a segment has seq=1000 and carries 500 bytes, it covers bytes 1000 to 1499, and the next segment starts at 1500. The receiver uses these numbers to put data back in order and throw away duplicates.

ACKs are cumulative. ACK=1500 means "I have every byte before 1500, send 1500 next." If segment 1500 is lost but 2000 arrives, the receiver keeps acking 1500 (duplicate ACKs). With the SACK option it can also say "I have 2000 to 2499" so the sender only resends the hole.

Retransmission happens in two ways:

- Timeout. The sender starts a timer (the RTO) for unacked data. TCP measures round trip time and sets the RTO from the smoothed RTT plus four times its variance, with a floor (about 200 ms on Linux, the RFC says 1 second). Each timeout doubles the RTO (exponential backoff).
- Fast retransmit. Three duplicate ACKs strongly suggest one segment was lost while later ones got through, so the sender resends it right away without waiting for the timer.

Flow control protects the receiver. Every segment carries a window field: how many more bytes the receiver has buffer space for (rwnd). The sender never has more unacked bytes in flight than that. This is the sliding window. As ACKs come back, the left edge moves forward and new bytes can be sent.

\`\`\`text
bytes:  [ acked | sent, not acked | can send now | cannot send yet ]
                 <----------- window = rwnd ----------->
\`\`\`

If the receiver's app stops reading, rwnd drops to 0 and the sender stops. It sends small window probes until the receiver opens the window again.

Congestion control protects the network. The sender keeps a second window, cwnd, which is its guess of how much the network path can handle. The amount in flight is limited by the smaller of the two:

\`\`\`text
in_flight <= min(rwnd, cwnd)
\`\`\`

The classic Reno style algorithm has four parts:

- Slow start. A new connection starts with a small cwnd (10 segments on modern Linux, it was 1 to 4 in older RFCs). Every ACK adds one segment to cwnd, so cwnd doubles every round trip. "Slow" is a historical name, the growth is exponential.
- Congestion avoidance. Once cwnd reaches the slow start threshold (ssthresh), growth becomes linear: about one segment per round trip. This is the additive increase in AIMD.
- Fast retransmit. On three duplicate ACKs, resend the missing segment at once.
- Fast recovery. After a fast retransmit, set ssthresh to half of cwnd and set cwnd to that new ssthresh (plus a little for the segments that clearly left the network), then continue in congestion avoidance. This is the multiplicative decrease.

A timeout is treated as worse news than duplicate ACKs, since nothing is getting through. Then ssthresh becomes half of cwnd and cwnd drops all the way to 1 segment, and slow start begins again.

\`\`\`text
cwnd
 ^          timeout
 |            |\\                 3 dup ACKs
 |           /  |               /|
 |          /   |            /   |  /
 |         /    |  slow     /    |/  (halve, then linear again)
 |        /     |  start   /
 |   slow/  CA  |    /  CA
 |  start       |   /
 +------------------------------------> time
\`\`\`

Modern stacks keep the same idea with better math. CUBIC (Linux default) grows cwnd as a cubic function of time since the last loss, which works better on fast, long links. BBR (from Google) estimates bottleneck bandwidth and round trip time directly instead of waiting for loss.

The one sentence that interviewers want: flow control stops the sender from drowning the receiver, congestion control stops all senders together from drowning the network.

Two small related things that come up:

- Nagle's algorithm holds back tiny writes until earlier data is acked, to avoid sending lots of tiny packets. Combined with delayed ACKs it can add latency to chatty protocols, so latency sensitive apps set \`TCP_NODELAY\`.
- Bandwidth delay product. To fill a 100 Mbit/s link with a 100 ms round trip you need about 1.25 MB in flight. That is why window scaling exists, since the raw window field tops out at 64 KB.`,
    },
    {
      id: "cn-ip",
      title: "IP addressing, subnetting and NAT",
      minutes: 16,
      body: `An IPv4 address is 32 bits, written as four decimal octets like 192.168.1.130. That gives about 4.3 billion addresses, which ran out years ago.

An IPv6 address is 128 bits, written as eight groups of four hex digits, like 2001:0db8:0000:0000:0000:0000:0000:0001. Leading zeros in a group can be dropped and one run of all zero groups can be replaced by \`::\`, so that becomes 2001:db8::1. Other differences worth naming:

- Enough addresses that NAT is not needed to save space.
- A fixed 40 byte header with no checksum and no fragmentation by routers (only the sender fragments).
- No broadcast. It uses multicast instead.
- ARP is replaced by Neighbor Discovery (NDP), and hosts can configure their own address (SLAAC).
- Loopback is ::1 and link local addresses start with fe80::.

The old way to split the space was classes, decided by the first octet:

- Class A: 1 to 126, default mask /8 (16 million hosts per network)
- Class B: 128 to 191, default mask /16 (65,534 hosts)
- Class C: 192 to 223, default mask /24 (254 hosts)
- Class D: 224 to 239, multicast
- Class E: 240 to 255, reserved
- 127.0.0.0/8 is loopback, which is why class A stops at 126

Classes wasted huge amounts of space. A company with 300 machines was too big for a class C and got a class B with 65 thousand addresses. CIDR (Classless Inter-Domain Routing, 1993) replaced classes. The prefix length can be anything from /0 to /32, written after a slash. CIDR also lets routers aggregate many small networks into one route, which keeps internet routing tables smaller.

A subnet mask marks which bits are the network part and which are the host part. /26 means the first 26 bits are network bits:

\`\`\`text
/26 = 11111111.11111111.11111111.11000000 = 255.255.255.192
\`\`\`

Rules you use every time:

- Addresses in a subnet: \`2 ** (32 - prefix)\`.
- Usable hosts: \`2 ** (32 - prefix) - 2\`, because the first address is the network address and the last is the broadcast address.
- Block size in the interesting octet: \`256 - mask_octet\`. Subnets start at multiples of the block size.

Worked example 1: 192.168.1.130/26.

- Mask 255.255.255.192, so the interesting octet is the last one. Block size is 256 minus 192, which is 64.
- Subnets start at 0, 64, 128, 192. 130 falls in the one starting at 128.
- Network address 192.168.1.128. Broadcast 192.168.1.191 (next block start minus one).
- Usable hosts 192.168.1.129 to 192.168.1.190, which is 62 hosts.

Worked example 2: 10.1.5.200/22.

- /22 is 255.255.252.0. The interesting octet is the third one, block size 256 minus 252, which is 4.
- Third octet blocks start at 0, 4, 8 and so on. 5 falls in the block 4 to 7.
- Network 10.1.4.0, broadcast 10.1.7.255, usable 10.1.4.1 to 10.1.7.254. That is 1,022 hosts.

Worked example 3: split 192.168.1.0/24 into four equal subnets.

- Four subnets need 2 more network bits, so /26. Block size 64.
- 192.168.1.0/26, 192.168.1.64/26, 192.168.1.128/26, 192.168.1.192/26, each with 62 usable hosts.

Worked example 4: smallest subnet that fits 50 hosts. You need \`2 ** h - 2 >= 50\`. h=5 gives 30 (too small), h=6 gives 62. So 6 host bits, a /26.

A quick table worth memorizing:

\`\`\`text
/24  255.255.255.0    254 usable
/25  255.255.255.128  126
/26  255.255.255.192   62
/27  255.255.255.224   30
/28  255.255.255.240   14
/29  255.255.255.248    6
/30  255.255.255.252    2   (classic point to point link)
\`\`\`

Two edge cases: a /32 is a single host route, and a /31 is allowed on point to point links with both addresses usable (RFC 3021). Mention them only if asked.

How a host decides where to send a packet: it ANDs its own IP with its mask and ANDs the destination IP with the same mask. If the results match, the destination is on the local network, so the host ARPs for the destination's MAC and sends directly. If not, it sends the frame to the default gateway's MAC and lets the router deal with it.

Python can check all of this, which is handy for practice:

\`\`\`python
import ipaddress

net = ipaddress.ip_interface("192.168.1.130/26").network
print(net)                    # 192.168.1.128/26
print(net.netmask)            # 255.255.255.192
print(net.broadcast_address)  # 192.168.1.191
hosts = list(net.hosts())
print(hosts[0], hosts[-1], len(hosts))  # 192.168.1.129 192.168.1.190 62
\`\`\`

Private ranges (RFC 1918) are not routed on the public internet. Anyone can use them inside their own network:

- 10.0.0.0/8 (10.0.0.0 to 10.255.255.255)
- 172.16.0.0/12 (172.16.0.0 to 172.31.255.255, so 172.32.x.x is public)
- 192.168.0.0/16

Also good to know: 127.0.0.0/8 is loopback, and 169.254.0.0/16 is link local, what a machine gives itself when DHCP fails.

NAT (network address translation) is how a whole house of private addresses shares one public IP. The home router rewrites the source of each outgoing packet from private IP and port to its public IP and a port it picks, and remembers the mapping in a translation table. Replies come back to that public port, the router looks up the mapping and rewrites the destination back to the private host.

\`\`\`text
inside 192.168.1.20:51000  ->  router rewrites to 203.0.113.5:62001  ->  server
reply to 203.0.113.5:62001 ->  table lookup  ->  192.168.1.20:51000
\`\`\`

This port based form is called PAT or NAPT. The costs of NAT: outside hosts cannot start connections to inside hosts without port forwarding, it breaks the end to end model, and peer to peer apps (video calls, games) need tricks like STUN, TURN and hole punching. IPv6 removes the need for it.`,
    },
    {
      id: "cn-routing",
      title: "Routing, ARP, DHCP, ICMP, ping and traceroute",
      minutes: 13,
      body: `A router forwards each packet by looking up the destination IP in its routing table. Each entry has a destination prefix, a next hop and an outgoing interface. When several entries match, the most specific one wins. This is longest prefix match.

\`\`\`text
Destination      Next hop      Interface
10.0.0.0/8       192.0.2.1     eth0
10.1.0.0/16      192.0.2.2     eth1
10.1.2.0/24      192.0.2.3     eth2
0.0.0.0/0        198.51.100.1  eth3   (default route)

Packet to 10.1.2.7  -> matches all four, /24 is longest -> eth2
Packet to 8.8.8.8   -> only the default route matches  -> eth3
\`\`\`

Static routing means an admin types the routes in. Simple, predictable, no protocol overhead, but it does not react when a link fails. Fine for small networks and for the default route on a home router.

Dynamic routing means routers run a protocol to discover routes and update them when the network changes. Two families:

- Distance vector (RIP is the textbook example). Each router tells its neighbors its whole table: "I can reach network N at cost C." Routers pick the cheapest neighbor (Bellman-Ford). Simple, but slow to converge and prone to count to infinity loops. Fixes include split horizon and poison reverse. RIP uses hop count with 15 as the maximum.
- Link state (OSPF, IS-IS). Each router floods information about its own links to every router in the area. Every router builds the same full map of the network and runs Dijkstra's shortest path algorithm on it. Faster convergence and no count to infinity, at the cost of more memory and CPU.

Both of these are interior protocols, used inside one organization's network (an autonomous system, AS). Between ASes the internet runs BGP, a path vector protocol. Each AS announces which prefixes it can reach and the list of ASes on the path. Routers choose routes based on policy (business relationships, cost, preferences) and path length, not just shortest distance. BGP runs over TCP port 179. A bad BGP announcement can take a big service off the internet, which is what happened in the 2021 Facebook outage when its routes were withdrawn.

ARP (Address Resolution Protocol) finds the MAC address for an IP address on the local network. IP gets a packet across networks, but on each link the frame needs a MAC destination.

\`\`\`text
Host 192.168.1.20 wants to send to 192.168.1.1 (its gateway)
1. Check ARP cache. Miss.
2. Broadcast: "Who has 192.168.1.1? Tell 192.168.1.20"
3. Gateway unicasts back: "192.168.1.1 is at aa:bb:cc:dd:ee:ff"
4. Host caches the mapping for a while and sends the frame.
\`\`\`

ARP has no authentication, so ARP spoofing (claiming to be the gateway) is a classic man in the middle attack on a local network. Gratuitous ARP is a host announcing its own mapping, used after failover.

DHCP gives a machine its network settings when it joins. It runs over UDP, server port 67 and client port 68. The four steps are DORA:

- Discover. The client broadcasts "any DHCP servers out there?" It has no IP yet, so the source is 0.0.0.0 and the destination is 255.255.255.255.
- Offer. A server offers an address and settings.
- Request. The client asks for the offered address (broadcast, so other servers know their offers were declined).
- Acknowledge. The server confirms and the lease starts.

The client gets an IP address, subnet mask, default gateway, DNS servers and a lease time. It renews at about half the lease time.

ICMP is IP's control and error channel. It sits at layer 3 and has no ports. Common message types:

- Echo Request and Echo Reply, used by ping.
- Destination Unreachable (network, host or port unreachable, or fragmentation needed).
- Time Exceeded, sent when a packet's TTL hits zero.

Every IP packet has a TTL (time to live, called hop limit in IPv6). Each router subtracts one, and when it hits zero the router drops the packet and sends Time Exceeded back. This stops packets from looping forever.

ping sends Echo Requests and measures the time to each Echo Reply. It tells you the host is reachable and the round trip time, and the loss rate if some replies never come. A failed ping does not prove the host is down, many firewalls drop ICMP.

traceroute uses TTL on purpose. It sends a probe with TTL 1, which the first router drops and answers with Time Exceeded, revealing its address. Then TTL 2 reveals the second router, and so on until the destination answers. Linux traceroute sends UDP probes to high ports by default, so the destination replies with Port Unreachable. Windows tracert sends ICMP Echo Requests. Rows of asterisks mean that hop did not reply, which is often just a firewall.

One more: MTU. Ethernet frames carry at most 1500 bytes of payload. Bigger IP packets must be fragmented, or with the Don't Fragment bit set, the router sends back "fragmentation needed" and the sender lowers its packet size. That is path MTU discovery.`,
    },
    {
      id: "cn-dns",
      title: "DNS end to end",
      minutes: 12,
      body: `DNS turns names like www.google.com into IP addresses. It is a distributed, hierarchical, heavily cached database.

The hierarchy, read right to left:

- Root servers (the "." at the end of every name). There are 13 root server identities, A through M, each served by hundreds of machines worldwide via anycast.
- TLD servers for .com, .org, .io, country codes and so on.
- Authoritative servers for a domain, run by the domain owner or their DNS provider. They hold the real records.

What happens when you look up www.example.com with nothing cached:

- The browser checks its own DNS cache.
- The OS checks its cache and the hosts file (/etc/hosts).
- The OS stub resolver sends the query to a recursive resolver: your ISP's, your company's, or a public one like 8.8.8.8 or 1.1.1.1.
- The resolver checks its cache. On a miss it asks a root server. The root does not know the answer but replies with a referral: "ask these .com servers."
- The resolver asks a .com TLD server, which refers it to example.com's authoritative name servers.
- The resolver asks the authoritative server, which returns the A record (the IP).
- The resolver caches the answer for its TTL and returns it to the OS, which returns it to the browser.

Recursive vs iterative, the question everyone gets:

- A recursive query says "give me the final answer, do whatever it takes." Your laptop sends recursive queries to the resolver.
- An iterative query says "give me the best answer you have." Root and TLD servers answer iteratively with referrals, and the resolver walks the chain itself.

So the client to resolver step is recursive, and the resolver to root, TLD and authoritative steps are iterative.

Record types you should know:

- A: name to IPv4 address.
- AAAA: name to IPv6 address.
- CNAME: an alias pointing to another name (www.example.com is an alias for example.netlify.app). A CNAME cannot coexist with other records at the same name, which is why you cannot put one at the bare domain. Providers offer ALIAS or flattening for that.
- MX: mail servers for the domain, with a priority (lower is preferred).
- NS: which servers are authoritative for a zone.
- TXT: free text, used for SPF, DKIM, DMARC and domain ownership checks.
- SOA: zone metadata (primary server, admin contact, serial number, timers).
- PTR: reverse lookup, IP to name.
- SRV: host and port for a named service.
- CAA: which certificate authorities may issue certificates for the domain.

TTL (time to live) is how many seconds a resolver may cache an answer. A long TTL means fewer queries and faster lookups, but changes take a long time to spread. Before migrating a site to a new IP, teams lower the TTL a day or so ahead (say from 86400 to 60), switch the record, then raise it again. Failed lookups (NXDOMAIN) are cached too, which is called negative caching.

Transport details:

- DNS uses UDP port 53 for normal queries.
- It falls back to TCP port 53 when the answer does not fit, and uses TCP for zone transfers between servers.
- DNS over HTTPS (DoH) and DNS over TLS (DoT) encrypt queries so the network cannot read or tamper with them.
- DNSSEC adds signatures so a resolver can verify an answer really came from the zone owner. It gives authenticity, not privacy.

DNS is also a traffic tool. Returning different IPs to different users gives simple load balancing, and GeoDNS returns the closest data center or CDN edge.

\`\`\`text
$ dig www.example.com +short
93.184.216.34

$ dig example.com MX
example.com.  3600  IN  MX  10 mail.example.com.
\`\`\`

The 3600 in that answer is the TTL in seconds.`,
    },
    {
      id: "cn-http",
      title: "HTTP: methods, status codes, cookies and versions",
      minutes: 16,
      body: `HTTP is a request and response protocol on top of TCP (or QUIC for HTTP/3). It is stateless: each request stands alone and the server does not remember the last one unless you add state with cookies or tokens.

A request has a method, a path, a version, headers and an optional body. A response has a status line, headers and an optional body.

\`\`\`text
GET /users/42 HTTP/1.1
Host: api.example.com
Accept: application/json
Authorization: Bearer eyJhbGciOi...

HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: max-age=60
ETag: "a1b2c3"

{"id": 42, "name": "Ada"}
\`\`\`

Methods:

- GET reads a resource. No body by convention.
- POST creates a resource or triggers processing. Each call can create a new thing.
- PUT replaces the resource at a known URL with the full body you send.
- PATCH applies a partial update.
- DELETE removes the resource.
- HEAD is GET without the body (check size or freshness).
- OPTIONS asks what is allowed. Browsers send it as the CORS preflight.

Two properties interviewers love:

- Safe means no side effects on the server: GET, HEAD, OPTIONS.
- Idempotent means doing it once or ten times leaves the server in the same state: GET, HEAD, OPTIONS, PUT, DELETE. Setting a user's email to x five times is the same as once. Deleting order 7 twice leaves it deleted (the second call may return 404, but the state is the same).
- POST is neither. Sending "create order" twice makes two orders. PATCH is not guaranteed idempotent ("increment counter by 1" is a valid PATCH).

Why it matters: clients, proxies and load balancers can safely retry idempotent requests after a timeout. For POSTs that must not repeat, like payments, APIs use an idempotency key header so the server can recognize and drop a retry.

GET vs POST beyond "read vs write": GET parameters go in the URL, so they show up in logs, history and bookmarks, and URLs have practical length limits. GET responses can be cached. POST puts data in the body. Neither is encrypted without HTTPS. POST is not more secure, just less visible.

Status codes by family:

- 1xx informational: 100 Continue, 101 Switching Protocols (WebSocket upgrade).
- 2xx success: 200 OK, 201 Created (with a Location header), 204 No Content.
- 3xx redirection: 301 Moved Permanently, 302 Found (temporary), 304 Not Modified (your cached copy is fine), 307 and 308 (temporary and permanent, and the method must not change).
- 4xx client error: 400 Bad Request, 401 Unauthorized (really means unauthenticated: who are you?), 403 Forbidden (I know who you are, you are not allowed), 404 Not Found, 405 Method Not Allowed, 409 Conflict, 429 Too Many Requests.
- 5xx server error: 500 Internal Server Error, 502 Bad Gateway (a proxy got a bad reply from upstream), 503 Service Unavailable (overloaded or down), 504 Gateway Timeout (a proxy gave up waiting on upstream).

301 vs 302: a 301 tells browsers and search engines the move is permanent, so they cache it and update indexes. A 302 says use the new URL this time but keep the old one. Historically browsers turned a redirected POST into a GET for both, which is why 307 and 308 exist.

Headers worth knowing: Host (required in 1.1, lets one IP serve many sites), Content-Type, Content-Length, Accept, Authorization, User-Agent, Cache-Control, ETag with If-None-Match (conditional requests that return 304), Location, Set-Cookie and Cookie, and the CORS headers like Access-Control-Allow-Origin.

Cookies, sessions and tokens:

- A cookie is a small key value pair the server asks the browser to store with Set-Cookie. The browser sends it back on every matching request. Important attributes: HttpOnly (JavaScript cannot read it, which limits XSS damage), Secure (HTTPS only), SameSite (limits cross site sending, which helps against CSRF), Expires or Max-Age, Domain and Path.
- A session is state kept on the server, like "user 42 is logged in, cart has 3 items", stored in memory, Redis or a database. The browser only holds a random session id, usually in a cookie. Easy to revoke (delete the session), but the server must store and share it across machines.
- A JWT is a signed token that carries the claims itself (user id, expiry). Any server with the key can verify it without a lookup, which scales well. The catch is revocation: a stolen JWT is valid until it expires, so you keep them short lived and pair them with refresh tokens.

HTTP versions:

- HTTP/1.0 opened a new TCP connection for every request.
- HTTP/1.1 added persistent connections (keep alive is the default), so many requests reuse one connection. Requests on one connection are still answered one at a time in order, so a slow response blocks the ones behind it (head of line blocking). Browsers work around this by opening about six connections per host. Pipelining existed but was almost never enabled.
- HTTP/2 switched to binary frames and multiplexing: many requests and responses interleave as separate streams over one TCP connection. It also compresses headers (HPACK). But all streams share one TCP byte stream, so one lost packet stalls every stream until it is retransmitted. That is head of line blocking at the TCP level.
- HTTP/3 runs over QUIC, which runs over UDP. QUIC handles streams itself, so a lost packet only stalls its own stream. It merges the transport and TLS 1.3 handshakes into one round trip (zero on resumption), and uses connection IDs so a connection survives switching from Wi-Fi to cellular.

REST is an architectural style for APIs over HTTP:

- Resources are nouns in URLs: /users, /users/42, /users/42/orders.
- Standard methods carry the verb: GET /users/42, POST /users, PATCH /users/42, DELETE /users/42.
- Stateless: every request carries what the server needs (auth token included).
- Use status codes for outcomes, and representations like JSON for data.
- Responses say whether they are cacheable.

A URL like POST /createUser or GET /deleteUser?id=42 is the classic sign of an API that is not RESTful.`,
    },
    {
      id: "cn-tls",
      title: "HTTPS, TLS and certificates",
      minutes: 13,
      body: `HTTPS is HTTP sent inside a TLS connection, normally on port 443. TLS gives three things:

- Confidentiality: nobody on the path can read the data.
- Integrity: nobody can change it without detection.
- Authentication: you are really talking to the server named in the URL (and optionally the server can check the client too, which is mutual TLS).

To understand the handshake, start with the two kinds of encryption.

- Symmetric encryption uses one shared key to encrypt and decrypt. AES and ChaCha20 are examples. It is very fast, but both sides need the same secret key, and you cannot just send it over the network in the clear.
- Asymmetric encryption uses a key pair. The public key can be shared with anyone, the private key never leaves its owner. Data encrypted with the public key can only be decrypted with the private key, and a signature made with the private key can be checked by anyone with the public key. RSA and elliptic curve (ECDSA, Ed25519) are examples. It solves key distribution, but it is far slower.

TLS uses both. Asymmetric crypto authenticates the server and agrees on a fresh shared secret. Then all the actual data is encrypted with fast symmetric keys derived from that secret.

The key agreement today is ephemeral Diffie-Hellman (ECDHE). Each side generates a temporary key pair, they swap public halves, and each computes the same shared secret without it ever crossing the wire. Because the keys are thrown away after the session, someone who steals the server's long term private key later still cannot decrypt traffic they recorded. That property is forward secrecy.

TLS 1.3 handshake, one round trip:

\`\`\`text
Client                                    Server
ClientHello
  supported ciphers, key share (ECDHE),
  SNI = www.example.com      ------->
                                          ServerHello + key share
                                          {Certificate}
                                          {CertificateVerify}  (signature with private key)
                             <-------     {Finished}
client verifies cert, computes keys
{Finished} + encrypted HTTP request ---->
\`\`\`

Everything in braces is already encrypted. On resumption TLS 1.3 can even send data in the very first flight (0-RTT), at the cost that those early bytes could be replayed, so it is only safe for idempotent requests.

TLS 1.2 needed two round trips: ClientHello, then ServerHello with Certificate and key exchange, then the client's key exchange plus Change Cipher Spec and Finished, then the server's Finished. It also allowed plain RSA key exchange (the client encrypts the secret with the server's RSA key), which has no forward secrecy. TLS 1.3 removed that and many weak ciphers.

Certificates answer the question "is this public key really google.com's?" A certificate binds a domain name (in the Subject Alternative Name field) to a public key, with validity dates, and it is signed by a certificate authority (CA).

The browser verifies:

- The chain: the server sends its leaf certificate and intermediates. Each one is signed by the next, ending at a root CA that is already in the browser or OS trust store.
- The name: the hostname in the URL matches a name in the certificate.
- The dates: not expired, not yet valid.
- Revocation status, via OCSP or revocation lists (in practice browsers lean on short lived certs and OCSP stapling).

Why this stops a man in the middle: an attacker can intercept the connection and present their own key, but they cannot get a trusted CA to sign a certificate for google.com with that key. The browser sees a bad chain and shows a warning. That is also why corporate TLS inspection only works when the company installs its own root CA on your laptop.

What HTTPS does not hide: the IP address you connect to, roughly how much data moves, and usually the hostname, since SNI in the ClientHello is sent in the clear (Encrypted Client Hello is fixing that). It also does nothing if the server itself is compromised.

Hashing is a separate tool that people mix up. A hash (SHA-256) is one way and has no key. TLS uses hashes inside signatures and MACs for integrity, but hashing is not encryption.`,
    },
    {
      id: "cn-url",
      title: "What happens when you type a URL and press Enter",
      minutes: 12,
      body: `This is the most common networking question for new grads. The trick is to give a clean end to end story first, then offer to go deep on any step. Here is the story for https://www.google.com.

1. The browser parses what you typed. If it is not a URL, it becomes a search. If the site is on the HSTS list (or was visited with an HSTS header), the browser upgrades to https before anything goes out. It also checks whether it has the page in its cache.

2. DNS lookup. The browser cache, then the OS cache and hosts file, then the recursive resolver. On a miss the resolver walks root, then .com TLD, then google.com's authoritative servers and gets an A or AAAA record. The IP is often a nearby edge server, not one central machine.

3. Getting to the first hop. The OS sees the IP is not on the local subnet (mask check), so it sends to the default gateway. If it does not know the gateway's MAC, it ARPs for it. The home router will NAT the private source address to its public IP.

4. TCP handshake. SYN, SYN+ACK, ACK to port 443. One round trip. (If the browser and server speak HTTP/3, it uses QUIC over UDP instead and combines this with step 5.)

5. TLS handshake. ClientHello with SNI www.google.com and ALPN offering h2 and http/1.1. The server returns its certificate. The browser checks the chain up to a trusted root, the hostname and the dates, and both sides derive symmetric session keys. ALPN settles on HTTP/2.

6. The HTTP request goes out, encrypted:

\`\`\`text
GET / HTTP/2
:authority: www.google.com
user-agent, accept, accept-language, cookies for google.com ...
\`\`\`

7. The trip across the internet. Packets go through your ISP and across autonomous systems along routes chosen by BGP, and each router forwards by longest prefix match, rewriting the layer 2 header at each hop.

8. On the server side, the request usually hits a load balancer or CDN edge first, which may terminate TLS, then a reverse proxy, then an application server. That server may read caches and databases and call other services before it builds the response.

9. The response comes back: a status line (maybe a 301 to a canonical URL first, then 200), headers like Content-Type, Cache-Control and Set-Cookie, and the HTML body, often compressed with gzip or brotli.

10. The browser renders. It parses HTML into the DOM, finds CSS, JavaScript and images and requests them (over the same HTTP/2 connection, or from a CDN), builds the CSSOM, combines them into a render tree, lays it out, paints, and composites layers on screen. JavaScript can change the DOM and trigger more requests.

11. The connection stays open for reuse (keep alive, or the HTTP/2 connection) and is closed later, with the four way close and TIME_WAIT on whichever side closes first.

How to handle it in the room:

- Say the outline in about a minute: URL parsing, DNS, TCP, TLS, HTTP request, server side, response, rendering.
- Then ask "which part would you like me to go deeper on?" and be ready for DNS caching, the handshakes, load balancers, or the rendering pipeline.
- Mentioning HSTS, ALPN, SNI, keep alive and the CDN shows depth without rambling.`,
    },
    {
      id: "cn-sockets",
      title: "Sockets, ports and client server programming",
      minutes: 12,
      body: `A socket is the operating system's handle for one end of a network conversation. Your program reads and writes the socket, and the kernel's TCP or UDP stack does the rest.

A port is a 16 bit number (0 to 65535) that tells the OS which process should get incoming data. Ranges:

- Well known, 0 to 1023: 22 SSH, 25 SMTP, 53 DNS, 80 HTTP, 443 HTTPS. Binding to these usually needs admin rights.
- Registered, 1024 to 49151: 3306 MySQL, 5432 PostgreSQL, 6379 Redis, 8080 for dev servers.
- Ephemeral, 49152 to 65535 by the standard (Linux uses 32768 to 60999 by default). The OS picks one of these as the source port for each outgoing connection.

A TCP connection is identified by its four tuple: source IP, source port, destination IP, destination port (plus the protocol, making a five tuple). This answers the common puzzle "how can one web server on port 443 talk to thousands of clients?" Every client connection has a different source IP or source port, so every four tuple is unique. The listening socket only accepts, and each accepted connection gets its own socket.

The server side calls, in order:

- \`socket()\` create the socket.
- \`bind()\` attach it to an IP and port.
- \`listen()\` mark it as passive, with a backlog queue of pending connections.
- \`accept()\` block until a client completes the handshake, then return a new connected socket for that client.
- \`recv()\` and \`send()\` on the connected socket, then \`close()\`.

The client side is shorter: \`socket()\`, \`connect()\` (this runs the three way handshake), then \`send()\`, \`recv()\` and \`close()\`.

A tiny TCP echo server and client in Python:

\`\`\`python
import socket

HOST, PORT = "127.0.0.1", 5000

def serve():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as srv:
        srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        srv.bind((HOST, PORT))
        srv.listen()
        while True:
            conn, addr = srv.accept()      # new socket per client
            with conn:
                while data := conn.recv(4096):  # b"" means the peer closed
                    conn.sendall(data)
\`\`\`

\`\`\`python
import socket

with socket.create_connection(("127.0.0.1", 5000)) as s:
    s.sendall(b"hello")
    print(s.recv(4096))   # b'hello'
\`\`\`

Details that show you have actually written this code:

- \`SOCK_STREAM\` is TCP, \`SOCK_DGRAM\` is UDP. \`AF_INET\` is IPv4, \`AF_INET6\` is IPv6.
- \`recv\` returning \`b""\` means the other side closed the connection.
- \`sendall\` loops until every byte is sent, while \`send\` may send only part.
- \`SO_REUSEADDR\` lets you restart the server right away even if old connections on that port are still in TIME_WAIT.
- TCP is a byte stream, so for real messages you add framing. A common pattern is a 4 byte length prefix:

\`\`\`python
import struct

def send_msg(sock, payload: bytes):
    sock.sendall(struct.pack("!I", len(payload)) + payload)

def recv_exact(sock, n):
    buf = b""
    while len(buf) < n:
        chunk = sock.recv(n - len(buf))
        if not chunk:
            raise ConnectionError("peer closed")
        buf += chunk
    return buf

def recv_msg(sock):
    (length,) = struct.unpack("!I", recv_exact(sock, 4))
    return recv_exact(sock, length)
\`\`\`

UDP has no connection, so there is no listen or accept:

\`\`\`python
import socket

sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.sendto(b"ping", ("127.0.0.1", 9999))
data, addr = sock.recvfrom(2048)   # one datagram, or block forever if it was lost
\`\`\`

The echo server above handles one client at a time, which is fine for learning and useless in production. Three ways to serve many clients:

- A thread (or process) per connection. Simple, but thousands of threads cost memory and context switches.
- An event loop with non blocking sockets and \`select\`, \`poll\` or \`epoll\` (Linux) or \`kqueue\` (BSD and macOS). One thread watches thousands of sockets and handles whichever is ready. This is how Nginx, Node.js and Python's \`asyncio\` work, and it is the classic answer to the C10k problem.
- A pool of worker processes, each running an event loop, to use every CPU core.

Can two processes listen on the same port? Normally no, the second \`bind\` fails with "address already in use". With \`SO_REUSEPORT\` on Linux, several processes can bind the same port and the kernel spreads incoming connections across them.`,
    },
    {
      id: "cn-scale",
      title: "Load balancers, proxies, CDNs and real time connections",
      minutes: 14,
      body: `Big services never expose one server directly. A few kinds of boxes sit in front, and interviewers expect you to know what each one does and at which layer.

A load balancer spreads incoming traffic across a pool of servers, runs health checks and stops sending traffic to servers that fail them. That gives you both scale and availability.

- A layer 4 load balancer works on IP addresses and ports. It forwards TCP connections or UDP packets without reading the content. Very fast, works for any protocol (databases, game servers, raw TCP), but it cannot route by URL or header. Example: AWS Network Load Balancer, or HAProxy in TCP mode.
- A layer 7 load balancer understands HTTP. It terminates the client connection (and usually TLS), reads the request, and can route by host, path, header or cookie: /api goes to one pool, /images to another. It can also retry, rewrite headers, compress, rate limit and do sticky sessions by cookie. It costs more CPU per request. Examples: AWS Application Load Balancer, Nginx, Envoy, HAProxy in HTTP mode.

Common balancing algorithms:

- Round robin, and weighted round robin for servers of different sizes.
- Least connections, good when requests vary a lot in duration.
- IP hash or consistent hashing, so the same client or key keeps landing on the same server (useful for caches).

Sticky sessions keep a user on one server. They help when sessions live in server memory, but they hurt even load spreading and failover. The better fix is a shared session store like Redis, so any server can handle any request.

Proxies:

- A forward proxy sits in front of clients and talks to the internet on their behalf. Servers see the proxy, not the client. Used for corporate content filtering, caching, and getting around restrictions. The client is configured to use it.
- A reverse proxy sits in front of servers. Clients think they are talking to the real server and do not know the backends exist. Used for TLS termination, load balancing, caching, compression, rate limiting, and hiding internal topology. Nginx in front of a Python app is the everyday example.

The one line version: a forward proxy hides the clients, a reverse proxy hides the servers. A load balancer is a kind of reverse proxy, and an API gateway is a reverse proxy with extra API concerns (auth, quotas, routing to microservices).

A CDN (content delivery network) is a large set of edge servers spread around the world that cache content close to users.

- Users get routed to a nearby edge, by anycast (many locations announce the same IP via BGP) or by DNS returning a close edge.
- On a cache hit, the edge answers directly, which cuts latency a lot (a round trip across the US takes around 60 to 70 ms even at the speed of light in fiber plus routing).
- On a miss, the edge fetches from your origin server, stores it according to Cache-Control and TTL, and serves it.
- Benefits: lower latency, much less load on the origin, and absorbing DDoS traffic.
- Things to mention: cache keys, invalidation or purge when content changes, versioned file names like app.3f9a.js so you can cache forever, and that CDNs serve dynamic content too by keeping warm connections to the origin.

Real time updates from server to browser. HTTP is request and response, so the server cannot just speak first. Four options:

- Short polling. The client asks every few seconds "anything new?" Simple, but most responses are empty and updates are delayed by up to the interval.
- Long polling. The client asks and the server holds the request open until there is news or a timeout, then the client immediately asks again. Near real time with plain HTTP, but each message costs a new request.
- Server-Sent Events (SSE). One long HTTP response with Content-Type text/event-stream that the server keeps writing events into. One way, server to client only, text only, and the browser's EventSource reconnects automatically. Great for notifications, live scores and streaming LLM tokens.
- WebSockets. Starts as an HTTP request with an Upgrade: websocket header. The server answers 101 Switching Protocols, and from then on the same TCP connection carries full duplex message frames in both directions. Best for chat, multiplayer games and collaborative editing.

\`\`\`text
GET /chat HTTP/1.1
Host: example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==

HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
\`\`\`

The trade offs to say out loud: WebSockets give the lowest latency and two way traffic, but every client holds an open connection, so servers need an event loop, load balancers must support long lived connections, and you need a way to send a message to a user connected to a different server (often a pub/sub layer like Redis). SSE is simpler and works through normal HTTP infrastructure when you only need server to client. Polling is fine when updates are rare.`,
    },
  ],
  qa: [
    {
      id: "cn-qa-osi",
      lesson: "cn-osi",
      level: 1,
      q: "Explain the OSI model.",
      a: "It is a seven layer reference model where each layer does one job and serves the layer above it. From the bottom: physical moves bits, data link moves frames on a local network with MAC addresses, network routes packets between networks with IP, transport gives process to process delivery with ports (TCP or UDP), session manages conversations, presentation handles encoding, compression and encryption, and application is the protocol the app speaks, like HTTP or DNS. Data is encapsulated on the way down, each layer adding its header, and unwrapped on the way up. In practice we run TCP/IP, but OSI is the vocabulary everyone uses, like calling something a layer 7 load balancer.",
      follow: {
        q: "Where does TLS fit?",
        a: "It runs on top of TCP and below HTTP, so people place it at the presentation layer or just call it part of the application layer in TCP/IP. Either answer is accepted if you explain that position.",
      },
    },
    {
      id: "cn-qa-tcpip-map",
      lesson: "cn-osi",
      level: 1,
      q: "How does the TCP/IP model map to OSI?",
      a: "TCP/IP has four layers. Link covers OSI physical and data link, Internet is OSI network (IP, ICMP), Transport is OSI transport (TCP, UDP), and Application covers OSI session, presentation and application (HTTP, DNS, TLS). The big difference is that OSI is a conceptual model while TCP/IP is what the internet actually runs, and TCP/IP folds the top three OSI layers into the application.",
    },
    {
      id: "cn-qa-hub-switch-router",
      lesson: "cn-osi",
      level: 1,
      q: "What is the difference between a hub, a switch and a router?",
      a: "A hub is layer 1. It copies every incoming bit to every port, so all devices share one collision domain. A switch is layer 2. It learns which MAC address is on which port and sends each frame only where it needs to go, inside one network. A router is layer 3. It reads the destination IP and forwards packets between different networks using its routing table, and a home router also does NAT and DHCP.",
      follow: {
        q: "As a packet crosses three routers, what changes in its headers?",
        a: "The source and destination MAC addresses are rewritten on every hop, and the TTL drops by one at each router. The source and destination IP addresses stay the same unless a NAT device rewrites them.",
      },
    },
    {
      id: "cn-qa-tcp-udp",
      lesson: "cn-tcp-udp",
      level: 1,
      q: "TCP vs UDP?",
      a: "TCP is connection oriented: it does a handshake and then guarantees the bytes arrive in order, once, with retransmission, flow control and congestion control. UDP is connectionless: it adds ports and a checksum and sends each datagram, with no delivery, ordering or congestion guarantees. TCP has a 20 byte minimum header, UDP has 8. You use TCP for web APIs, SSH, email and databases, and UDP for DNS, voice and video calls, games and as the base for QUIC.",
      follow: {
        q: "Why would a video call prefer UDP if some packets are lost?",
        a: "A retransmitted audio frame from 300 ms ago is useless, the call has moved on. It is better to drop it, conceal the gap and keep latency low, which TCP will not let you do because it insists on in order delivery.",
      },
    },
    {
      id: "cn-qa-dns-udp",
      lesson: "cn-tcp-udp",
      level: 2,
      q: "Why does DNS use UDP, and when does it use TCP?",
      a: "A DNS query and its answer usually fit in one small packet each, so a TCP handshake would add a whole round trip before the question is even sent. With UDP the lookup is one round trip, and the client just retries on a timeout. DNS switches to TCP when the response is too large for UDP (the server sets the truncated bit and the client retries over TCP) and for zone transfers between servers. DNS over TLS and DNS over HTTPS also run over TCP.",
    },
    {
      id: "cn-qa-stream",
      lesson: "cn-tcp-udp",
      level: 3,
      q: "TCP is a byte stream. What does that mean for code that sends messages?",
      a: "TCP does not keep message boundaries. Two `send` calls can arrive in one `recv`, and one `send` can be split across several `recv` calls. So the receiver must not assume one recv equals one message. You add framing, usually a fixed size length prefix before each message or a delimiter like a newline, and you loop on recv until you have the full message. UDP is the opposite: one sendto is exactly one datagram on the other side.",
      follow: {
        q: "Does `sendall` fix this?",
        a: "No. `sendall` only makes sure every byte you passed gets written, it says nothing about how the receiver's reads are chunked. Framing is still needed.",
      },
    },
    {
      id: "cn-qa-handshake",
      lesson: "cn-handshake",
      level: 2,
      q: "Walk me through the TCP three way handshake. Why three and not two?",
      a: "The client sends SYN with its initial sequence number x. The server replies SYN+ACK with its own sequence number y and ack x+1. The client sends ACK with ack y+1 and both sides are established. It needs three because each side has to pick a sequence number and know the other side received it. With two messages the server never learns whether its sequence number arrived, and an old duplicate SYN could make the server open a connection nobody asked for.",
      follow: {
        q: "Why are initial sequence numbers random?",
        a: "So an attacker cannot predict them and inject forged segments into the connection, and so stray segments from an old connection are unlikely to fall inside the new one's window.",
      },
    },
    {
      id: "cn-qa-close",
      lesson: "cn-handshake",
      level: 2,
      q: "How is a TCP connection closed, and why does it take four steps?",
      a: "TCP is full duplex, so each direction is closed separately. The side that is done sends FIN, the other side ACKs it, and it can keep sending its own data for a while (a half close). When it is done it sends its own FIN, and the first side ACKs that. If the second side has nothing more to send it often combines its ACK and FIN, so you may see only three packets.",
      follow: {
        q: "What is half close used for?",
        a: "A client can send FIN to say it has finished sending the request, while still reading the server's response. Some protocols and tools like netcat rely on that end of input signal.",
      },
    },
    {
      id: "cn-qa-timewait",
      lesson: "cn-handshake",
      level: 3,
      q: "What is TIME_WAIT and why does it exist?",
      a: "TIME_WAIT is the state the side that closes first stays in for twice the maximum segment lifetime after sending the final ACK, which is 60 seconds on Linux. It exists so that if that final ACK is lost and the peer resends its FIN, we can still ACK it. It also lets old delayed segments from this connection expire, so they cannot be mistaken for data on a new connection with the same four tuple. The downside is that a host closing many short connections can pile up TIME_WAIT sockets and run out of ephemeral ports.",
      follow: {
        q: "How do you deal with too many TIME_WAIT sockets?",
        a: "Reuse connections with keep alive or connection pools, let the client be the side that closes, and on Linux enable tcp_tw_reuse for outgoing connections. SO_REUSEADDR is for the different problem of rebinding a listening port after a restart.",
      },
    },
    {
      id: "cn-qa-closewait",
      lesson: "cn-handshake",
      level: 3,
      q: "Your server has thousands of sockets in CLOSE_WAIT. What is wrong?",
      a: "CLOSE_WAIT means the peer has sent FIN and our kernel has ACKed it, but our application has not called close on the socket yet. A large pile almost always means a bug in our code: connections leak because an error path skips close, or a pool never releases them. Unlike TIME_WAIT it will not clear by itself. I would look for missing close calls or context managers and check the code path that handles the peer disconnecting.",
    },
    {
      id: "cn-qa-synflood",
      lesson: "cn-handshake",
      level: 3,
      q: "What is a SYN flood and how do SYN cookies stop it?",
      a: "In a SYN flood the attacker sends huge numbers of SYNs, often with spoofed source addresses, and never completes the handshake. Each one takes a slot in the server's half open connection backlog, the backlog fills, and real clients cannot connect. With SYN cookies the server stores nothing when a SYN arrives. It encodes the connection details and a secret into the sequence number of its SYN+ACK, and when a real client's ACK comes back with that number plus one, it rebuilds the connection from it. Spoofed SYNs then cost almost nothing.",
    },
    {
      id: "cn-qa-reliable",
      lesson: "cn-reliability",
      level: 2,
      q: "How does TCP guarantee reliable, in order delivery over an unreliable network?",
      a: "Every byte has a sequence number, so the receiver can reorder segments and drop duplicates. The receiver sends cumulative ACKs saying the next byte it expects. The sender keeps unacked data and retransmits it either when a timer based on measured round trip time expires or after three duplicate ACKs (fast retransmit). A checksum catches corrupted segments, which are simply dropped and later resent.",
      follow: {
        q: "What does SACK add?",
        a: "Selective acknowledgment lets the receiver report exactly which blocks beyond the gap it already has, so the sender resends only the missing pieces instead of everything after the hole.",
      },
    },
    {
      id: "cn-qa-flow-congestion",
      lesson: "cn-reliability",
      level: 2,
      q: "Flow control vs congestion control?",
      a: "Flow control protects the receiver. The receiver advertises a window (rwnd), how much free buffer it has, and the sender never has more unacked data than that. Congestion control protects the network. The sender keeps its own congestion window (cwnd) based on signals like loss and delay. The amount in flight is the minimum of the two windows. Example: a fast server sending to a slow phone app is limited by flow control, many users sharing a busy link are limited by congestion control.",
    },
    {
      id: "cn-qa-slowstart",
      lesson: "cn-reliability",
      level: 3,
      q: "Explain slow start and congestion avoidance. What happens on packet loss?",
      a: "A new connection starts with a small congestion window and adds one segment per ACK, so the window doubles every round trip. That is slow start, and it is actually exponential. When the window reaches the slow start threshold it switches to congestion avoidance and grows by about one segment per round trip. On three duplicate ACKs, Reno does fast retransmit and fast recovery: ssthresh and cwnd both drop to half and it continues linearly. On a timeout it is more drastic: ssthresh goes to half and cwnd drops to one segment, back into slow start.",
      follow: {
        q: "What do modern systems use instead of Reno?",
        a: "Linux defaults to CUBIC, which grows the window as a cubic function of time since the last loss and works better on high bandwidth links. Google's BBR estimates bottleneck bandwidth and round trip time directly instead of waiting for loss.",
      },
    },
    {
      id: "cn-qa-subnet-mask",
      lesson: "cn-ip",
      level: 1,
      q: "What is a subnet mask?",
      a: "A subnet mask is a 32 bit value that marks which part of an IP address is the network and which part is the host. A /24 mask, 255.255.255.0, means the first 24 bits are network. To check if two addresses are on the same subnet you AND each with the mask and compare. For example 192.168.1.10 and 192.168.1.200 with /24 both give 192.168.1.0, so they can talk directly without a router.",
      follow: {
        q: "How many usable hosts does a /27 have?",
        a: "32 addresses minus the network and broadcast addresses, so 30 usable hosts.",
      },
    },
    {
      id: "cn-qa-subnet-calc",
      lesson: "cn-ip",
      level: 2,
      q: "Given 192.168.1.130/26, what are the network address, broadcast address and usable range?",
      a: "A /26 mask is 255.255.255.192, so the block size in the last octet is 256 minus 192, which is 64. Blocks start at 0, 64, 128 and 192, and 130 falls in the one starting at 128. So the network address is 192.168.1.128, the broadcast is 192.168.1.191, and the usable hosts are 192.168.1.129 to 192.168.1.190, which is 62 hosts.",
      follow: {
        q: "How would you split a /24 into eight equal subnets?",
        a: "Eight subnets need 3 borrowed bits, so /27 with a block size of 32: .0, .32, .64 and so on up to .224, each with 30 usable hosts.",
      },
    },
    {
      id: "cn-qa-cidr",
      lesson: "cn-ip",
      level: 2,
      q: "What is CIDR and why did classful addressing go away?",
      a: "Classful addressing fixed the network size by the first octet: class A was /8, B was /16, C was /24. That wasted enormous space, since an organization needing 300 addresses had to take a class B with 65 thousand. CIDR lets the prefix be any length, like /22 for about a thousand hosts, so allocations fit the need. It also allows route aggregation, where many contiguous networks are advertised as one shorter prefix, which keeps internet routing tables manageable.",
    },
    {
      id: "cn-qa-ipv6",
      lesson: "cn-ip",
      level: 1,
      q: "IPv4 vs IPv6?",
      a: "IPv4 addresses are 32 bits, about 4.3 billion, and they ran out, which is why NAT is everywhere. IPv6 addresses are 128 bits, written in hex like 2001:db8::1, so every device can have a global address. IPv6 also has a simpler fixed 40 byte header, no broadcast (it uses multicast), Neighbor Discovery instead of ARP, and stateless address autoconfiguration. The two are not directly compatible, so networks run them side by side (dual stack) during the transition.",
    },
    {
      id: "cn-qa-nat",
      lesson: "cn-ip",
      level: 2,
      q: "What is NAT and what problems does it cause?",
      a: "NAT lets many devices with private addresses share one public IP. When a device sends out a packet, the router rewrites the private source IP and port to its public IP and a port it chooses, and stores the mapping. Replies to that public port get translated back to the right private device. The costs are that outside hosts cannot start connections inward without port forwarding, it breaks the end to end model, and peer to peer apps need hole punching or relay servers like STUN and TURN.",
      follow: {
        q: "Name the private IPv4 ranges.",
        a: "10.0.0.0/8, 172.16.0.0/12 (172.16 through 172.31) and 192.168.0.0/16.",
      },
    },
    {
      id: "cn-qa-local-or-gateway",
      lesson: "cn-ip",
      level: 2,
      q: "How does a host decide whether to send a packet directly or to its default gateway?",
      a: "It ANDs its own IP with its subnet mask and ANDs the destination with the same mask. If the network parts match, the destination is on the same subnet, so it ARPs for the destination's MAC and sends the frame straight to it. If not, it sends the frame to the default gateway's MAC address, still with the final destination IP in the IP header, and the router forwards it on.",
    },
    {
      id: "cn-qa-arp",
      lesson: "cn-routing",
      level: 1,
      q: "What is ARP?",
      a: "ARP maps an IPv4 address to a MAC address on the local network. When a host needs to send to 192.168.1.1 and does not know its MAC, it broadcasts \"who has 192.168.1.1?\" and the owner replies with its MAC address. The host caches that answer for a while. ARP has no authentication, so on a shared network an attacker can send fake replies and pretend to be the gateway, which is ARP spoofing.",
      follow: {
        q: "What replaces ARP in IPv6?",
        a: "Neighbor Discovery Protocol, which uses ICMPv6 neighbor solicitation and advertisement messages sent to multicast addresses instead of broadcast.",
      },
    },
    {
      id: "cn-qa-dhcp",
      lesson: "cn-routing",
      level: 2,
      q: "How does a device get an IP address when it joins a network?",
      a: "Through DHCP, in four steps called DORA. The client broadcasts a Discover, a server answers with an Offer, the client broadcasts a Request for that offer, and the server sends an Acknowledgment. The client gets an IP address, subnet mask, default gateway, DNS servers and a lease time, and renews at about half the lease. It runs over UDP ports 67 and 68, and broadcast is needed because the client has no address yet.",
      follow: {
        q: "What happens if no DHCP server answers?",
        a: "The machine gives itself a link local address in 169.254.0.0/16, which works only for talking to neighbors on the same link, so you usually see \"no internet\".",
      },
    },
    {
      id: "cn-qa-ping-traceroute",
      lesson: "cn-routing",
      level: 2,
      q: "How do ping and traceroute work?",
      a: "ping sends ICMP Echo Request packets and times the Echo Replies, which gives reachability, round trip time and loss. traceroute exploits the TTL field. It sends probes with TTL 1, then 2, then 3, and each router that decrements a probe to zero drops it and sends back an ICMP Time Exceeded message, which reveals that router's address. It stops when the destination itself replies. On Linux the probes are UDP to high ports so the destination answers with Port Unreachable, and Windows tracert uses ICMP echo.",
      follow: {
        q: "Does a failed ping mean the server is down?",
        a: "No. Many firewalls and cloud setups drop ICMP, so the host may be fine. Trying a TCP connection to the actual service port is a better test.",
      },
    },
    {
      id: "cn-qa-routing",
      lesson: "cn-routing",
      level: 3,
      q: "Distance vector vs link state routing, and where does BGP fit?",
      a: "In distance vector, like RIP, each router shares its routing table with its neighbors and picks the neighbor with the lowest advertised cost (Bellman-Ford). It is simple but converges slowly and can hit count to infinity loops. In link state, like OSPF, every router floods its own link information, so each builds a full map of the network and runs Dijkstra to find shortest paths. That converges faster but uses more memory and CPU. Both run inside one organization. BGP runs between autonomous systems across the internet, as a path vector protocol over TCP, choosing routes by policy and AS path rather than pure distance.",
      follow: {
        q: "What is longest prefix match?",
        a: "When several routing table entries match a destination, the router uses the most specific one. For 10.1.2.7, a 10.1.2.0/24 route beats 10.0.0.0/8, and the default route 0.0.0.0/0 matches only when nothing else does.",
      },
    },
    {
      id: "cn-qa-dns",
      lesson: "cn-dns",
      level: 1,
      q: "How does DNS work?",
      a: "DNS is a distributed, hierarchical, cached database that maps names to records like IP addresses. When you look up www.example.com, the browser and OS check their caches, then ask a recursive resolver such as your ISP's or 8.8.8.8. If the resolver has no cached answer it asks a root server, which refers it to the .com TLD servers, which refer it to example.com's authoritative servers, which return the A record. The resolver caches the answer for its TTL and returns it to you.",
      follow: {
        q: "Why is DNS so fast in practice if it takes so many steps?",
        a: "Caching at every level. The root and .com referrals are almost always cached at the resolver, so a typical lookup is one hop to the resolver, and popular names are answered straight from its cache.",
      },
    },
    {
      id: "cn-qa-dns-recursive",
      lesson: "cn-dns",
      level: 2,
      q: "Recursive vs iterative DNS queries?",
      a: "With a recursive query the client says \"get me the final answer\" and the server does all the work. Your laptop sends recursive queries to its resolver. With an iterative query the server just returns the best it has, often a referral to another server, and the asker follows up itself. The resolver queries root, TLD and authoritative servers iteratively. So it is recursive from you to the resolver and iterative from the resolver outward.",
    },
    {
      id: "cn-qa-dns-records",
      lesson: "cn-dns",
      level: 2,
      q: "What DNS record types do you know, and what is a CNAME?",
      a: "A maps a name to an IPv4 address and AAAA to IPv6. CNAME makes a name an alias of another name, so the resolver then looks up the target. MX lists mail servers with priorities, NS names the authoritative servers for a zone, TXT holds text like SPF records and domain verification, PTR does reverse lookups, and SOA holds zone metadata. A CNAME cannot sit next to other records at the same name, so you cannot put one at the bare domain like example.com, which is why providers offer ALIAS or CNAME flattening.",
      follow: {
        q: "What does TTL do, and what would you change before moving a site to a new IP?",
        a: "TTL is how long resolvers may cache the record. A day or so before the move you lower it to something like 60 seconds, switch the record, and raise it again after.",
      },
    },
    {
      id: "cn-qa-http-https",
      lesson: "cn-tls",
      level: 1,
      q: "HTTP vs HTTPS?",
      a: "HTTPS is the same HTTP protocol sent inside a TLS connection, usually on port 443 instead of 80. TLS encrypts the traffic so people on the network cannot read it, protects integrity so they cannot change it, and authenticates the server with a certificate so you know you are really talking to that domain. Plain HTTP sends everything, passwords and cookies included, in clear text. The cost of HTTPS is a TLS handshake (one extra round trip with TLS 1.3) and some CPU, which is tiny on modern hardware.",
    },
    {
      id: "cn-qa-get-post",
      lesson: "cn-http",
      level: 1,
      q: "GET vs POST?",
      a: "GET retrieves a resource. It is safe and idempotent, its parameters go in the URL, and responses can be cached and bookmarked. POST sends data in the body to create something or trigger processing, and it is not idempotent, so sending it twice may create two orders. Because GET parameters land in URLs, they end up in server logs and browser history, so sensitive data should not go there. POST is not encrypted either, only HTTPS does that.",
      follow: {
        q: "Can a GET request have a body?",
        a: "The spec does not forbid it but gives it no meaning, and many servers and proxies ignore or reject it, so you should not rely on it.",
      },
    },
    {
      id: "cn-qa-put-patch",
      lesson: "cn-http",
      level: 2,
      q: "PUT vs PATCH?",
      a: "PUT replaces the whole resource at a URL with the representation you send. If you PUT a user with only a name, fields you left out are expected to be cleared or reset. PATCH applies a partial update, so you send only the fields that change. PUT is idempotent by definition. PATCH is not guaranteed to be, because a patch like \"add 1 to the counter\" changes the result each time.",
      follow: {
        q: "Can PUT create a resource?",
        a: "Yes. If the client knows the URL, PUT /users/42 can create user 42 when it does not exist, and the server returns 201 Created.",
      },
    },
    {
      id: "cn-qa-idempotent",
      lesson: "cn-http",
      level: 2,
      q: "Which HTTP methods are idempotent and why does it matter?",
      a: "GET, HEAD, OPTIONS, PUT and DELETE are idempotent, meaning doing the request once or many times leaves the server in the same state. POST is not and PATCH is not guaranteed. It matters for retries: when a request times out, clients, proxies and load balancers can safely retry an idempotent one. For POSTs that must not happen twice, like a payment, APIs accept an idempotency key so the server can detect and ignore the duplicate.",
      follow: {
        q: "Is DELETE still idempotent if the second call returns 404?",
        a: "Yes. Idempotency is about server state, not the response code. After one or two calls the resource is gone either way.",
      },
    },
    {
      id: "cn-qa-301-302",
      lesson: "cn-http",
      level: 2,
      q: "301 vs 302?",
      a: "301 Moved Permanently says the resource has a new URL for good. Browsers cache it and search engines move their ranking to the new URL. 302 Found is a temporary redirect, so clients use the new URL this time but keep using the old one next time. Use 301 for things like moving http to https or a domain change, and 302 for temporary cases like sending a logged out user to a login page.",
      follow: {
        q: "Then what are 307 and 308?",
        a: "They are the temporary and permanent redirects that require the client to keep the same method and body. Old browsers turned a redirected POST into a GET for 301 and 302, so 307 and 308 were added to remove that ambiguity.",
      },
    },
    {
      id: "cn-qa-401-403",
      lesson: "cn-http",
      level: 1,
      q: "401 vs 403?",
      a: "401 Unauthorized really means unauthenticated. The server does not know who you are, because you sent no credentials or bad ones, and it should include a WWW-Authenticate header saying how to log in. 403 Forbidden means the server knows who you are but you are not allowed to do this, and logging in again will not help. Example: no token gets 401, a regular user calling an admin endpoint gets 403.",
      follow: {
        q: "When might a server return 404 instead of 403?",
        a: "When even revealing that the resource exists would leak information, for example another user's private repository. GitHub returns 404 in that case.",
      },
    },
    {
      id: "cn-qa-status-5xx",
      lesson: "cn-http",
      level: 2,
      q: "What is the difference between 500, 502, 503 and 504?",
      a: "500 means the application itself failed, like an unhandled exception. 502 Bad Gateway comes from a proxy or load balancer that got an invalid response from the upstream server, for example because the app crashed mid request. 503 Service Unavailable means the server is overloaded or down for maintenance, often with a Retry-After header. 504 Gateway Timeout means a proxy gave up waiting for the upstream to answer. The last three point you at the layer behind the proxy.",
    },
    {
      id: "cn-qa-cookies",
      lesson: "cn-http",
      level: 2,
      q: "Cookies vs sessions vs JWT?",
      a: "A cookie is just a small piece of data the server asks the browser to store and send back with every request to that site. It is the transport. A session is state kept on the server, keyed by a random session id that usually lives in a cookie, so logout is easy, you just delete the session, but every server needs access to the session store. A JWT is a signed token that carries the user's claims itself, so any server can verify it without a lookup, but revoking one before it expires is hard, which is why they are kept short lived with refresh tokens.",
      follow: {
        q: "Which cookie flags would you set on a session cookie?",
        a: "HttpOnly so JavaScript cannot read it, Secure so it only goes over HTTPS, and SameSite=Lax or Strict to limit cross site requests and help against CSRF.",
      },
    },
    {
      id: "cn-qa-http-versions",
      lesson: "cn-http",
      level: 3,
      q: "Compare HTTP/1.1, HTTP/2 and HTTP/3.",
      a: "HTTP/1.1 keeps connections alive so requests reuse them, but on each connection responses come back one at a time in order, so browsers open about six connections per host. HTTP/2 uses binary frames and multiplexes many streams over a single TCP connection with header compression, which removes HTTP level head of line blocking. But all streams still share one TCP byte stream, so a single lost packet stalls all of them. HTTP/3 runs over QUIC on UDP, where each stream is independent at the transport level, the transport and TLS 1.3 handshakes are combined into one round trip, and connections can survive a network change like Wi-Fi to cellular.",
      follow: {
        q: "Why build QUIC on UDP instead of fixing TCP?",
        a: "TCP lives in operating system kernels and middleboxes that inspect it, so changing it takes many years. UDP passes through almost everything, and QUIC can be implemented and updated in user space by browsers and servers.",
      },
    },
    {
      id: "cn-qa-rest",
      lesson: "cn-http",
      level: 2,
      q: "What makes an API RESTful?",
      a: "Resources are identified by URLs that are nouns, like /users/42/orders, and the HTTP method carries the action: GET to read, POST to create, PUT or PATCH to update, DELETE to remove. Each request is stateless and carries everything the server needs, including auth. It uses standard status codes, representations like JSON, and responses say whether they can be cached. Endpoints like POST /createUser or GET /deleteUser are signs of an RPC style API wearing a REST costume.",
      follow: {
        q: "How would you version a REST API?",
        a: "Most teams put the version in the path, like /v1/users, because it is visible and easy to route. Headers or media types also work but are harder to test in a browser.",
      },
    },
    {
      id: "cn-qa-tls",
      lesson: "cn-tls",
      level: 2,
      q: "How does TLS work?",
      a: "In TLS 1.3 the client sends a ClientHello with the ciphers it supports, the server name (SNI) and an ephemeral Diffie-Hellman key share. The server answers with its own key share, its certificate, a signature proving it holds the certificate's private key, and a Finished message. Both sides compute the same shared secret from the key shares and derive symmetric session keys. The client checks the certificate chain and hostname, sends its Finished, and from there all HTTP data is encrypted with fast symmetric crypto like AES-GCM. The whole thing takes one round trip.",
      follow: {
        q: "What is forward secrecy?",
        a: "Because the Diffie-Hellman keys are ephemeral and thrown away, someone who records the traffic and later steals the server's private key still cannot decrypt the old sessions.",
      },
    },
    {
      id: "cn-qa-sym-asym",
      lesson: "cn-tls",
      level: 2,
      q: "Symmetric vs asymmetric encryption, and why does TLS use both?",
      a: "Symmetric encryption uses one shared key for both directions, like AES. It is very fast but you need a safe way to share the key. Asymmetric encryption uses a public and private key pair, like RSA or elliptic curves. Anyone can use the public key, only the owner holds the private key, and it supports signatures, but it is much slower. TLS uses asymmetric crypto to authenticate the server and agree on a secret, then switches to symmetric encryption for the bulk data.",
    },
    {
      id: "cn-qa-cert",
      lesson: "cn-tls",
      level: 3,
      q: "How does a browser decide to trust a website's certificate?",
      a: "The certificate binds a domain name to a public key and is signed by a certificate authority. The server sends its certificate plus intermediates, and the browser checks each signature up the chain until it reaches a root CA already in its trust store. It also checks that the hostname matches a name in the Subject Alternative Name field, that the certificate is within its validity dates, and that it has not been revoked. Then the server must prove it holds the matching private key by signing part of the handshake.",
      follow: {
        q: "So how does a man in the middle get caught?",
        a: "The attacker can present their own key, but no trusted CA will sign a certificate for that domain with it, so the chain check fails and the browser shows a warning. Corporate TLS inspection only works because the company installs its own root CA on your machine.",
      },
    },
    {
      id: "cn-qa-url",
      lesson: "cn-url",
      level: 2,
      q: "What happens when you type google.com into a browser and press Enter?",
      a: "The browser parses the URL, applies HSTS to force https, and checks its cache. It resolves the name through the browser cache, OS cache and a recursive resolver, which may walk root, .com and Google's authoritative servers to get an IP that is usually a nearby edge. It ARPs for the gateway if needed, opens a TCP connection to port 443 with the three way handshake, and runs a TLS handshake where it checks Google's certificate and uses ALPN to agree on HTTP/2. It sends the GET request, which crosses the internet via BGP routes and reaches a load balancer and then app servers, and the response (maybe a redirect first) comes back with HTML. The browser parses it, fetches CSS, JS and images, builds the DOM and render tree, lays out, paints, and keeps the connection open for reuse.",
      follow: {
        q: "What changes if the site uses HTTP/3?",
        a: "The browser connects with QUIC over UDP instead of TCP, and the transport and TLS handshakes happen together in one round trip. Browsers usually learn a site supports HTTP/3 from an Alt-Svc header or a DNS HTTPS record.",
      },
    },
    {
      id: "cn-qa-socket",
      lesson: "cn-sockets",
      level: 2,
      q: "What is a socket, and how can one server on port 443 handle thousands of clients?",
      a: "A socket is the OS handle for one end of a connection, created with socket, then bound, listened on and accepted on the server side. A TCP connection is identified by the four tuple of source IP, source port, destination IP and destination port. All clients share the destination 443, but each has a different source IP or port, so every connection is unique. The listening socket only accepts new connections, and accept returns a new socket for each client.",
      follow: {
        q: "How does the server actually service all those sockets?",
        a: "Either a thread per connection, or more commonly an event loop with non blocking sockets and epoll or kqueue, where one thread handles whichever sockets are ready. Nginx, Node.js and asyncio work this way.",
      },
    },
    {
      id: "cn-qa-ports",
      lesson: "cn-sockets",
      level: 1,
      q: "What is a port, and name some well known ones.",
      a: "A port is a 16 bit number from 0 to 65535 that tells the OS which process should receive the data arriving at an IP address. Ports below 1024 are well known: 22 SSH, 25 SMTP, 53 DNS, 80 HTTP, 443 HTTPS. Common registered ones are 3306 for MySQL, 5432 for PostgreSQL and 6379 for Redis. When a client connects, the OS picks a high ephemeral port as its source port.",
    },
    {
      id: "cn-qa-lb",
      lesson: "cn-scale",
      level: 2,
      q: "Layer 4 vs layer 7 load balancer?",
      a: "A layer 4 load balancer works on IPs and ports and forwards TCP or UDP connections without looking at the content. It is very fast and works for any protocol, but cannot make decisions based on the request. A layer 7 load balancer understands HTTP. It terminates the connection, usually TLS too, reads the request and can route by path, host, headers or cookies, retry failed requests and add rate limiting. For example, /api to one pool and /static to another needs layer 7.",
      follow: {
        q: "How does a load balancer know a server is unhealthy?",
        a: "Health checks. It periodically opens a TCP connection or calls an HTTP endpoint like /health and removes a server from rotation after a few failures, adding it back once checks pass.",
      },
    },
    {
      id: "cn-qa-proxy",
      lesson: "cn-scale",
      level: 2,
      q: "Forward proxy vs reverse proxy?",
      a: "A forward proxy sits in front of clients and makes requests to the internet for them, so servers see the proxy instead of the client. Companies use them for filtering and caching. A reverse proxy sits in front of servers, so clients think the proxy is the server and never see the backends. It is used for TLS termination, load balancing, caching, compression and hiding internal structure, like Nginx in front of a Python app. Short version: a forward proxy hides clients, a reverse proxy hides servers.",
    },
    {
      id: "cn-qa-cdn",
      lesson: "cn-scale",
      level: 1,
      q: "What is a CDN and how does it work?",
      a: "A CDN is a network of edge servers around the world that cache content close to users. Users are routed to a nearby edge using anycast or DNS. On a cache hit the edge answers directly, which cuts latency and takes load off the origin. On a miss it fetches from the origin, caches it per the Cache-Control headers, and serves it. CDNs also absorb DDoS traffic. You handle updates with purges or by putting a version hash in file names so they can be cached forever.",
      follow: {
        q: "How do you push an urgent update to a file the CDN cached for a day?",
        a: "Either purge that URL through the CDN's API, or, better for static assets, ship it under a new versioned file name and update the HTML that references it.",
      },
    },
    {
      id: "cn-qa-websocket",
      lesson: "cn-scale",
      level: 2,
      q: "WebSockets vs long polling vs Server-Sent Events?",
      a: "Long polling keeps a normal HTTP request open until the server has news, then the client immediately asks again, so it works everywhere but costs a request per message. SSE is one long HTTP response the server keeps writing text events into. It is one way from server to client and the browser reconnects automatically, which fits notifications or streaming LLM output. WebSockets start with an HTTP Upgrade request and a 101 response, then the same TCP connection carries messages both ways with low overhead, which fits chat, games and collaborative editing. The cost of WebSockets is that every client holds a long lived stateful connection, so scaling needs care.",
      follow: {
        q: "How do you send a message to a user whose WebSocket is on a different server?",
        a: "Put a pub/sub layer like Redis or Kafka behind the WebSocket servers. Each server subscribes for the users it holds and forwards messages it receives to their connections.",
      },
    },
  ],
  quiz: [
    {
      id: "cn-mcq-router-layer",
      lesson: "cn-osi",
      q: "At which OSI layer does a router mainly make its forwarding decision?",
      options: [
        "Data link (layer 2)",
        "Network (layer 3)",
        "Transport (layer 4)",
        "Physical (layer 1)",
      ],
      correct: 1,
      why: "A router reads the destination IP address and looks it up in its routing table, which is layer 3 work. Data link is the tempting pick because routers do rewrite MAC headers on every hop, but that is a side effect, the decision is made on the IP address.",
    },
    {
      id: "cn-mcq-pdu",
      lesson: "cn-osi",
      q: "What is the PDU called at the transport layer when using TCP?",
      options: [
        "Packet",
        "Segment",
        "Frame",
        "Datagram",
      ],
      correct: 1,
      why: "TCP data plus its header is a segment. Packet is the layer 3 name and frame is layer 2. Datagram is what you call a UDP unit, which is why it is a tempting but wrong answer for TCP.",
    },
    {
      id: "cn-mcq-switch",
      lesson: "cn-osi",
      q: "A switch decides which port to send a frame out of based on what?",
      options: [
        "The destination IP address and its routing table",
        "The destination port number",
        "The destination MAC address and its learned MAC table",
        "Nothing, it sends every frame out of every port",
      ],
      correct: 2,
      why: "A switch is a layer 2 device. It learns which MAC address lives behind which port and forwards frames only there. Sending everything everywhere is what a hub does, and routing by IP is a router's job.",
    },
    {
      id: "cn-mcq-tcpip-app",
      lesson: "cn-osi",
      q: "The application layer of the four layer TCP/IP model corresponds to which OSI layers?",
      options: [
        "Only application (7)",
        "Session, presentation and application (5, 6 and 7)",
        "Transport and application (4 and 7)",
        "Network through application (3 to 7)",
      ],
      correct: 1,
      why: "TCP/IP folds the top three OSI layers into one application layer, which is why things like TLS and serialization live there. Transport is its own layer in both models, so it is not part of the TCP/IP application layer.",
    },
    {
      id: "cn-mcq-udp-header",
      lesson: "cn-tcp-udp",
      q: "How big is a UDP header?",
      options: [
        "20 bytes",
        "40 bytes",
        "8 bytes",
        "It varies with options, 8 to 60 bytes",
      ],
      correct: 2,
      why: "UDP has just four 16 bit fields: source port, destination port, length and checksum, so 8 bytes. 20 bytes is the minimum TCP header (and also the minimum IPv4 header), and 40 bytes is the fixed IPv6 header. Only TCP and IPv4 have variable options.",
    },
    {
      id: "cn-mcq-udp-use",
      lesson: "cn-tcp-udp",
      q: "Which of these normally runs over UDP?",
      options: [
        "A typical DNS query",
        "An SSH session",
        "Sending email with SMTP",
        "An HTTP/1.1 API call",
      ],
      correct: 0,
      why: "A DNS query and answer fit in one packet each, so UDP avoids a handshake round trip. SSH, SMTP and HTTP/1.1 all need a reliable ordered stream and use TCP. HTTP/3 does use UDP through QUIC, but HTTP/1.1 does not.",
    },
    {
      id: "cn-mcq-stream",
      lesson: "cn-tcp-udp",
      q: "A client calls `send(b\"abc\")` and then `send(b\"def\")` on a TCP socket. What can the server's first `recv(1024)` return?",
      options: [
        "Always exactly b\"abc\"",
        "Always b\"abcdef\" since both fit in 1024 bytes",
        "b\"abc\" or b\"def\", whichever arrives first",
        "Any prefix of b\"abcdef\", for example b\"abcdef\" or b\"ab\"",
      ],
      correct: 3,
      why: "TCP is a byte stream with no message boundaries, so the receiver can see the bytes merged or split in any way, but always in order. Exactly b\"abc\" is what you would get with UDP datagrams, and b\"def\" first is impossible because TCP keeps order.",
    },
    {
      id: "cn-mcq-synack",
      lesson: "cn-handshake",
      q: "A client sends SYN with seq=1000. What acknowledgment number does the server put in its SYN+ACK?",
      options: [
        "1000",
        "1001",
        "0, since no data has been sent yet",
        "Its own initial sequence number plus 1",
      ],
      correct: 1,
      why: "The SYN flag consumes one sequence number, so the server acknowledges 1001, the next byte it expects. Its own initial sequence number goes in the sequence field, and the client acknowledges that one plus 1 in the final ACK.",
    },
    {
      id: "cn-mcq-timewait-side",
      lesson: "cn-handshake",
      q: "Which side of a TCP connection ends up in TIME_WAIT?",
      options: [
        "The side that sent the first FIN (the active closer)",
        "The side that received the first FIN",
        "Always the server",
        "Always the client",
      ],
      correct: 0,
      why: "Whoever closes first sends the final ACK, so it waits 2 times MSL in case that ACK is lost. It is not tied to client or server. A server that closes connections itself will collect TIME_WAIT sockets. The side that receives the first FIN goes through CLOSE_WAIT and LAST_ACK instead.",
    },
    {
      id: "cn-mcq-closewait",
      lesson: "cn-handshake",
      q: "`netstat` shows thousands of your server's sockets stuck in CLOSE_WAIT. What is the most likely cause?",
      options: [
        "The network is dropping the final ACK",
        "Your application is not calling close() on sockets after the peer disconnects",
        "Normal TIME_WAIT behavior that will clear in 60 seconds",
        "A SYN flood attack",
      ],
      correct: 1,
      why: "CLOSE_WAIT means the peer's FIN was received and acked and the kernel is waiting for your app to close its end, so a pile up is a socket leak in your code. It does not clear on a timer like TIME_WAIT, and a SYN flood would show half open SYN_RECV entries instead.",
    },
    {
      id: "cn-mcq-syncookie",
      lesson: "cn-handshake",
      q: "What do SYN cookies let a server avoid?",
      options: [
        "Doing the three way handshake at all",
        "Encrypting the first data segment",
        "Using random initial sequence numbers",
        "Storing any state for a connection until the client's final ACK arrives",
      ],
      correct: 3,
      why: "With SYN cookies the server encodes the connection details into its initial sequence number and keeps nothing in the backlog, so spoofed SYNs cannot fill it. The handshake still happens, and the cookie actually replaces the random ISN with a computed one, so the other options are wrong.",
    },
    {
      id: "cn-mcq-three",
      lesson: "cn-handshake",
      q: "Why does TCP need a three way handshake instead of two messages?",
      options: [
        "The third message carries the first byte of encrypted data",
        "Two messages would not leave time to measure bandwidth",
        "Both sides must send their initial sequence number and confirm the other side received it",
        "The third message tells routers to reserve capacity",
      ],
      correct: 2,
      why: "SYN carries the client's ISN, SYN+ACK confirms it and carries the server's, and the last ACK confirms the server's. With two messages the server would never know its ISN arrived, and stale SYNs could open bogus connections. TCP does no bandwidth measurement or router reservation during the handshake, and encryption belongs to TLS.",
    },
    {
      id: "cn-mcq-rwnd",
      lesson: "cn-reliability",
      q: "What is the window size field in the TCP header used for?",
      options: [
        "Congestion control: the network tells the sender how busy it is",
        "Counting how many segments were lost",
        "Setting the retransmission timeout",
        "Flow control: the receiver tells the sender how much buffer space it has",
      ],
      correct: 3,
      why: "The advertised window is the receiver's free buffer, so it is flow control. Congestion control uses cwnd, which the sender keeps privately and never sends in the header. That is the classic mix up.",
    },
    {
      id: "cn-mcq-slowstart",
      lesson: "cn-reliability",
      q: "During slow start, how does the congestion window change?",
      options: [
        "It roughly doubles every round trip",
        "It grows by one segment every round trip",
        "It stays fixed at the receiver's window",
        "It halves every round trip until loss stops",
      ],
      correct: 0,
      why: "Each ACK adds one segment, and a full window of ACKs comes back each round trip, so cwnd doubles. Growing by one segment per round trip is congestion avoidance, which kicks in after cwnd reaches ssthresh. Despite the name, slow start is exponential.",
    },
    {
      id: "cn-mcq-dupack",
      lesson: "cn-reliability",
      q: "What does a TCP sender do after receiving three duplicate ACKs?",
      options: [
        "Retransmits the missing segment right away without waiting for the timer",
        "Closes the connection with RST",
        "Resets cwnd to one segment and restarts slow start",
        "Ignores them, duplicates are normal",
      ],
      correct: 0,
      why: "Three duplicate ACKs mean later segments arrived but one is missing, so fast retransmit resends it immediately and fast recovery halves cwnd. Resetting cwnd to one segment is the reaction to a timeout, which is treated as a worse signal.",
    },
    {
      id: "cn-mcq-timeout",
      lesson: "cn-reliability",
      q: "In TCP Reno, what happens to cwnd and ssthresh after a retransmission timeout?",
      options: [
        "ssthresh becomes half of cwnd and cwnd drops to 1 segment",
        "Both become half of cwnd",
        "cwnd doubles to recover faster",
        "Nothing changes, only the segment is resent",
      ],
      correct: 0,
      why: "A timeout means nothing is getting through, so Reno cuts hard: ssthresh to half and cwnd back to one segment, then slow start. Halving both is what fast recovery does after three duplicate ACKs, which is the tempting wrong answer.",
    },
    {
      id: "cn-mcq-ack",
      lesson: "cn-reliability",
      q: "A receiver sends ACK=5001. What does it mean?",
      options: [
        "It has received every byte up to 5000 and expects byte 5001 next",
        "It received the segment numbered 5001",
        "It received 5001 segments so far",
        "Byte 5001 was lost and should be resent immediately",
      ],
      correct: 0,
      why: "TCP ACKs are cumulative and name the next byte expected, so ACK=5001 covers everything through 5000. Sequence numbers count bytes, not segments. An ACK alone does not mean loss, only repeated duplicate ACKs suggest that.",
    },
    {
      id: "cn-mcq-inflight",
      lesson: "cn-reliability",
      q: "The receiver advertises a window of 64 KB and the sender's congestion window is 16 KB. How much unacknowledged data can be in flight?",
      options: [
        "16 KB",
        "64 KB",
        "80 KB",
        "48 KB",
      ],
      correct: 0,
      why: "The sender is limited by the smaller of the two windows, min(rwnd, cwnd), which is 16 KB here. Picking 64 KB ignores congestion control, and the windows are never added or subtracted.",
    },
    {
      id: "cn-mcq-hosts26",
      lesson: "cn-ip",
      q: "How many usable host addresses does a /26 subnet have?",
      options: [
        "64",
        "30",
        "62",
        "126",
      ],
      correct: 2,
      why: "A /26 leaves 6 host bits, so 2 to the 6th is 64 addresses, minus the network and broadcast addresses gives 62. 64 forgets to subtract those two, 30 is a /27 and 126 is a /25.",
    },
    {
      id: "cn-mcq-netaddr27",
      lesson: "cn-ip",
      q: "What is the network address of 192.168.10.77/27?",
      options: [
        "192.168.10.0",
        "192.168.10.64",
        "192.168.10.77",
        "192.168.10.96",
      ],
      correct: 1,
      why: "A /27 mask is 255.255.255.224, so blocks in the last octet are 32 wide: 0, 32, 64, 96. 77 is in the block starting at 64. 192.168.10.0 would be the answer for a /24, and 96 is the start of the next block.",
    },
    {
      id: "cn-mcq-which22",
      lesson: "cn-ip",
      q: "Which subnet does 10.1.5.200 belong to if the prefix is /22?",
      options: [
        "10.1.5.0/22",
        "10.1.0.0/22",
        "10.1.4.0/22",
        "10.1.8.0/22",
      ],
      correct: 2,
      why: "A /22 mask is 255.255.252.0, so the third octet moves in blocks of 4: 0, 4, 8. 5 falls in the 4 to 7 block, giving 10.1.4.0/22 (range 10.1.4.0 to 10.1.7.255). 10.1.5.0 is not on a /22 boundary, which is the common slip.",
    },
    {
      id: "cn-mcq-bcast25",
      lesson: "cn-ip",
      q: "What is the broadcast address of 172.16.45.130/25?",
      options: [
        "172.16.45.127",
        "172.16.45.128",
        "172.16.45.255",
        "172.16.255.255",
      ],
      correct: 2,
      why: "A /25 splits the last octet into 0 to 127 and 128 to 255. 130 is in the upper half, so the network is 172.16.45.128 and the broadcast is 172.16.45.255. 127 is the broadcast of the lower half, and 172.16.255.255 would be for a /16.",
    },
    {
      id: "cn-mcq-mask20",
      lesson: "cn-ip",
      q: "What dotted decimal mask matches /20?",
      options: [
        "255.255.255.240",
        "255.255.224.0",
        "255.240.0.0",
        "255.255.240.0",
      ],
      correct: 3,
      why: "20 bits is 8 plus 8 plus 4, so the third octet is 11110000, which is 240, giving 255.255.240.0. 255.255.255.240 is a /28, 255.255.224.0 is a /19 and 255.240.0.0 is a /12.",
    },
    {
      id: "cn-mcq-fit50",
      lesson: "cn-ip",
      q: "What is the smallest subnet (longest prefix) that can hold 50 hosts?",
      options: [
        "/27",
        "/25",
        "/28",
        "/26",
      ],
      correct: 3,
      why: "You need 2 to the h minus 2 to be at least 50. Five host bits gives only 30 usable, six gives 62, so /26. A /27 is too small, and a /25 works but wastes space, so it is not the smallest.",
    },
    {
      id: "cn-mcq-private",
      lesson: "cn-ip",
      q: "Which of these addresses is NOT in a private RFC 1918 range?",
      options: [
        "172.31.200.1",
        "10.255.1.1",
        "192.168.0.1",
        "172.32.0.5",
      ],
      correct: 3,
      why: "The private block 172.16.0.0/12 runs from 172.16.0.0 to 172.31.255.255, so 172.32.0.5 is a public address. People often remember \"172 is private\" and forget the range stops at 172.31.",
    },
    {
      id: "cn-mcq-last28",
      lesson: "cn-ip",
      q: "What is the last usable host address in the subnet containing 192.168.1.37/28?",
      options: [
        "192.168.1.47",
        "192.168.1.46",
        "192.168.1.62",
        "192.168.1.254",
      ],
      correct: 1,
      why: "A /28 has blocks of 16: 32 to 47 contains 37. The broadcast is .47, so the last usable host is .46. Picking .47 forgets that the broadcast address cannot be assigned, and .254 assumes a /24.",
    },
    {
      id: "cn-mcq-count26",
      lesson: "cn-ip",
      q: "How many /26 subnets fit inside one /24?",
      options: [
        "2",
        "6",
        "64",
        "4",
      ],
      correct: 3,
      why: "Going from /24 to /26 borrows 2 bits, and 2 to the 2nd is 4: .0, .64, .128 and .192. 64 is the number of addresses in each /26, not the number of subnets.",
    },
    {
      id: "cn-mcq-range29",
      lesson: "cn-ip",
      q: "What is the usable host range for 200.10.20.99/29?",
      options: [
        "200.10.20.96 to 200.10.20.103",
        "200.10.20.97 to 200.10.20.102",
        "200.10.20.99 to 200.10.20.106",
        "200.10.20.1 to 200.10.20.254",
      ],
      correct: 1,
      why: "A /29 has blocks of 8, and 99 is in the 96 to 103 block. .96 is the network and .103 the broadcast, so .97 to .102 are usable (6 hosts). The range .96 to .103 includes those two reserved addresses, and starting at .99 ignores block boundaries.",
    },
    {
      id: "cn-mcq-same-subnet",
      lesson: "cn-ip",
      q: "With a /26 mask, are 192.168.1.60 and 192.168.1.70 on the same subnet?",
      options: [
        "Yes, both are in 192.168.1.0/24",
        "Yes, they are only 10 apart",
        "No, .60 is in 192.168.1.0/26 and .70 is in 192.168.1.64/26",
        "No, because one is even and one is odd",
      ],
      correct: 2,
      why: "With /26 the boundaries are at 0, 64, 128 and 192, and 64 sits between them. So traffic between them must go through a router. Thinking in /24 terms is the trap, and how far apart two addresses are says nothing by itself.",
    },
    {
      id: "cn-mcq-ipv6-len",
      lesson: "cn-ip",
      q: "How long is an IPv6 address?",
      options: [
        "128 bits",
        "64 bits",
        "48 bits",
        "32 bits",
      ],
      correct: 0,
      why: "IPv6 addresses are 128 bits, written as eight groups of 16 bits in hex. 32 bits is IPv4, 48 bits is a MAC address, and 64 bits is the usual size of the host part (interface ID) of an IPv6 address, which is why it is tempting.",
    },
    {
      id: "cn-mcq-lpm",
      lesson: "cn-routing",
      q: "A router has routes for 10.0.0.0/8, 10.1.0.0/16, 10.1.2.0/24 and 0.0.0.0/0. Which one does it use for a packet to 10.1.2.9?",
      options: [
        "10.0.0.0/8",
        "0.0.0.0/0",
        "10.1.2.0/24",
        "Whichever route was added first",
      ],
      correct: 2,
      why: "All four match, and routers use longest prefix match, so the most specific route, the /24, wins. The default route only applies when nothing more specific matches, and the order routes were added does not matter.",
    },
    {
      id: "cn-mcq-traceroute",
      lesson: "cn-routing",
      q: "How does traceroute discover each router on the path?",
      options: [
        "It sends probes with increasing TTL and each router that drops one at TTL 0 replies with ICMP Time Exceeded",
        "Each router appends its address to the packet as it passes",
        "It asks DNS for the list of routers on the path",
        "It sends ARP requests to each hop",
      ],
      correct: 0,
      why: "TTL starts at 1 and goes up by one per round, so each hop in turn is the one that drops the probe and reveals itself. IP has no field that records the path, DNS knows nothing about routes, and ARP only works on the local network.",
    },
    {
      id: "cn-mcq-dhcp",
      lesson: "cn-routing",
      q: "What is the correct order of the DHCP messages when a client joins a network?",
      options: [
        "Request, Offer, Discover, Acknowledge",
        "Discover, Request, Offer, Acknowledge",
        "Discover, Offer, Request, Acknowledge",
        "Offer, Discover, Acknowledge, Request",
      ],
      correct: 2,
      why: "DORA: the client broadcasts Discover, servers send Offers, the client Requests one offer, and that server Acknowledges. Requesting before an offer exists makes no sense, which rules out the shuffled versions.",
    },
    {
      id: "cn-mcq-ospf",
      lesson: "cn-routing",
      q: "Which describes OSPF?",
      options: [
        "A link state protocol where each router builds a full map and runs Dijkstra",
        "A distance vector protocol that uses hop count with a maximum of 15",
        "The protocol that routes traffic between internet service providers",
        "A protocol that maps IP addresses to MAC addresses",
      ],
      correct: 0,
      why: "OSPF floods link state information inside an organization and every router computes shortest paths with Dijkstra. The hop count limit of 15 describes RIP, routing between ISPs is BGP, and IP to MAC is ARP.",
    },
    {
      id: "cn-mcq-arp",
      lesson: "cn-routing",
      q: "A host knows the IP of its default gateway but not its MAC address. What does it do?",
      options: [
        "Sends a DNS query for the gateway's MAC",
        "Broadcasts an ARP request asking who has that IP",
        "Asks the DHCP server for the MAC",
        "Sends an ICMP echo to the gateway",
      ],
      correct: 1,
      why: "ARP is the tool for IP to MAC on the local link: a broadcast request and a unicast reply, then the answer is cached. DNS maps names to IPs, not IPs to MACs, and DHCP gives the gateway's IP but not its MAC.",
    },
    {
      id: "cn-mcq-cname",
      lesson: "cn-dns",
      q: "Which DNS record makes www.example.com an alias for another hostname?",
      options: [
        "A",
        "PTR",
        "CNAME",
        "NS",
      ],
      correct: 2,
      why: "A CNAME points one name at another name, and the resolver then looks up the target. An A record points to an IPv4 address, PTR is for reverse lookups, and NS names a zone's authoritative servers.",
    },
    {
      id: "cn-mcq-recursive",
      lesson: "cn-dns",
      q: "In a normal lookup, which query is recursive?",
      options: [
        "The resolver's query to a root server",
        "The resolver's query to a .com TLD server",
        "Your laptop's query to its DNS resolver",
        "The TLD server's referral back to the resolver",
      ],
      correct: 2,
      why: "The laptop asks the resolver for the final answer and lets it do the work, which is a recursive query. The resolver then talks to root, TLD and authoritative servers iteratively, getting referrals and following them itself.",
    },
    {
      id: "cn-mcq-ttl",
      lesson: "cn-dns",
      q: "Why would you lower a DNS record's TTL a day before moving a site to a new IP address?",
      options: [
        "So packets to the site get fewer router hops",
        "So resolvers cache the old answer only briefly and switch to the new IP quickly",
        "So the record is protected by DNSSEC",
        "So the domain registration renews sooner",
      ],
      correct: 1,
      why: "TTL is how long resolvers may cache the answer. With a short TTL in place before the change, the old IP expires from caches within minutes. It has nothing to do with IP packet TTL, which is about hop counts, and nothing to do with DNSSEC or the registrar.",
    },
    {
      id: "cn-mcq-mx",
      lesson: "cn-dns",
      q: "An email is sent to someone at example.com. Which record does the sending server look up to find where to deliver it?",
      options: [
        "TXT",
        "MX",
        "CNAME",
        "SOA",
      ],
      correct: 1,
      why: "MX records list the mail servers for a domain with priorities, and the sender tries the lowest number first. TXT holds SPF and DKIM data used to check mail, which is why it is tempting, but it does not say where to deliver.",
    },
    {
      id: "cn-mcq-idem",
      lesson: "cn-http",
      q: "Which HTTP method is idempotent but not safe?",
      options: [
        "GET",
        "POST",
        "PATCH",
        "PUT",
      ],
      correct: 3,
      why: "PUT changes server state, so it is not safe, but putting the same body twice leaves the same result, so it is idempotent. GET is idempotent and also safe. POST is neither, and PATCH is not guaranteed to be idempotent.",
    },
    {
      id: "cn-mcq-403",
      lesson: "cn-http",
      q: "A logged in user with a valid token calls an admin only endpoint. What status code fits best?",
      options: [
        "401 Unauthorized",
        "404 Not Found",
        "400 Bad Request",
        "403 Forbidden",
      ],
      correct: 3,
      why: "The server knows who the user is, they just lack permission, so 403. 401 is for missing or invalid credentials, when logging in might help. 404 is sometimes used to hide a resource's existence, but 403 is the standard answer here.",
    },
    {
      id: "cn-mcq-301",
      lesson: "cn-http",
      q: "You moved a page to a new URL for good and want browsers and search engines to update. Which status code do you return?",
      options: [
        "302 Found",
        "304 Not Modified",
        "301 Moved Permanently",
        "307 Temporary Redirect",
      ],
      correct: 2,
      why: "301 marks the move as permanent, so it gets cached and search engines transfer the old URL's ranking. 302 and 307 are temporary, and 304 is not a redirect at all, it tells the client its cached copy is still valid.",
    },
    {
      id: "cn-mcq-h2-hol",
      lesson: "cn-http",
      q: "What problem does HTTP/2 still have that HTTP/3 fixes?",
      options: [
        "It can only send one request at a time per connection",
        "It sends headers uncompressed",
        "It cannot be used with TLS",
        "Head of line blocking at the TCP level, where one lost packet stalls every stream",
      ],
      correct: 3,
      why: "HTTP/2 multiplexes streams over one TCP connection, so TCP's in order delivery makes all streams wait for a lost packet. QUIC delivers each stream independently. One request at a time per connection describes HTTP/1.1, and HTTP/2 already compresses headers with HPACK.",
    },
    {
      id: "cn-mcq-httponly",
      lesson: "cn-http",
      q: "Which cookie attribute stops JavaScript on the page from reading the cookie?",
      options: [
        "Secure",
        "SameSite=Strict",
        "Max-Age",
        "HttpOnly",
      ],
      correct: 3,
      why: "HttpOnly hides the cookie from document.cookie, which limits damage from XSS. Secure only means the cookie is sent over HTTPS, SameSite controls whether it is sent on cross site requests, and Max-Age sets its lifetime.",
    },
    {
      id: "cn-mcq-502",
      lesson: "cn-http",
      q: "Nginx in front of your app returns 502 Bad Gateway. What does that most likely mean?",
      options: [
        "Nginx could not get a valid response from the upstream app server",
        "The client sent a malformed request",
        "The client is not logged in",
        "Nginx waited too long for the upstream and gave up",
      ],
      correct: 0,
      why: "502 means the proxy reached out upstream and got a bad response or none at all, for example because the app crashed or is not listening. Giving up after waiting too long is 504 Gateway Timeout, the close cousin that people mix up. A malformed client request is 400.",
    },
    {
      id: "cn-mcq-tls-asym",
      lesson: "cn-tls",
      q: "In TLS, what is asymmetric (public key) cryptography mainly used for?",
      options: [
        "Encrypting all the application data in the session",
        "Compressing the HTTP headers",
        "Authenticating the server and agreeing on a shared secret",
        "Replacing TCP's checksum",
      ],
      correct: 2,
      why: "Public key operations are slow, so TLS uses them only in the handshake, for the certificate signature and the Diffie-Hellman key agreement. The bulk data is then encrypted with fast symmetric ciphers like AES, which is why encrypting everything asymmetrically is the wrong pick.",
    },
    {
      id: "cn-mcq-tls13-rtt",
      lesson: "cn-tls",
      q: "How many round trips does a full TLS 1.3 handshake take before the client can send application data?",
      options: [
        "2",
        "3",
        "1",
        "0, always",
      ],
      correct: 2,
      why: "TLS 1.3 sends the key share in the ClientHello, so one round trip is enough. TLS 1.2 needed 2. Zero round trips is only possible with 0-RTT on session resumption, not on a first connection.",
    },
    {
      id: "cn-mcq-cert-mitm",
      lesson: "cn-tls",
      q: "Why can't an attacker on public Wi-Fi simply intercept your HTTPS connection to your bank and present their own key?",
      options: [
        "The Wi-Fi network encrypts all traffic already",
        "TCP checksums detect the changed packets",
        "The bank's IP address is secret",
        "No trusted certificate authority will sign a certificate for the bank's domain with the attacker's key",
      ],
      correct: 3,
      why: "The browser checks that the certificate chains to a trusted root and matches the hostname, so a fake key gets a warning. TCP checksums only catch accidental corruption, an attacker can just recompute them. Wi-Fi encryption stops at the access point, and IP addresses are public.",
    },
    {
      id: "cn-mcq-https-hides",
      lesson: "cn-tls",
      q: "With HTTPS, which of these can a network observer usually still see?",
      options: [
        "The server's IP address and usually the hostname via SNI",
        "The URL path and query string",
        "Your cookies",
        "The body of the response",
      ],
      correct: 0,
      why: "TLS encrypts everything inside the connection, including the path, headers, cookies and body. The IP header is not encrypted, and the SNI field in the ClientHello usually sends the hostname in the clear unless Encrypted Client Hello is used.",
    },
    {
      id: "cn-mcq-url-first",
      lesson: "cn-url",
      q: "You type a domain you have never visited into the browser. Which of these network steps happens first?",
      options: [
        "The TCP three way handshake",
        "Resolving the domain name to an IP address with DNS",
        "The TLS handshake",
        "Sending the HTTP GET request",
      ],
      correct: 1,
      why: "The browser needs an IP address before it can open a TCP connection, so DNS comes first. Then TCP, then TLS on top of TCP, then the HTTP request inside TLS. People sometimes jump straight to the handshake and forget DNS.",
    },
    {
      id: "cn-mcq-4tuple",
      lesson: "cn-sockets",
      q: "One client opens two separate TCP connections to the same server on port 443. How does the server tell them apart?",
      options: [
        "They have different client source ports, so the four tuples differ",
        "The server assigns each a different listening port",
        "By the client's MAC address",
        "It cannot, the second connection replaces the first",
      ],
      correct: 0,
      why: "A connection is identified by source IP, source port, destination IP and destination port. The client's OS picks a different ephemeral source port for each connection. The server keeps listening on 443 only, and MAC addresses never reach the server across routers.",
    },
    {
      id: "cn-mcq-accept",
      lesson: "cn-sockets",
      q: "On a TCP server, which call returns a new socket dedicated to one client?",
      options: [
        "listen()",
        "bind()",
        "connect()",
        "accept()",
      ],
      correct: 3,
      why: "accept() waits for a completed handshake and returns a new connected socket, while the listening socket keeps accepting others. listen() only marks the socket as passive, bind() attaches the address, and connect() is the client side call.",
    },
    {
      id: "cn-mcq-l7",
      lesson: "cn-scale",
      q: "Which of these can a layer 7 load balancer do that a layer 4 one cannot?",
      options: [
        "Spread TCP connections across several servers",
        "Send /api requests to one server pool and /images to another",
        "Remove a server that stops responding to health checks",
        "Forward UDP traffic",
      ],
      correct: 1,
      why: "Routing by URL path needs the load balancer to read the HTTP request, which is layer 7. Layer 4 balancers also spread connections and run health checks, and they handle UDP, which an HTTP balancer generally does not.",
    },
    {
      id: "cn-mcq-reverse",
      lesson: "cn-scale",
      q: "Nginx sits in front of three app servers, terminates TLS and forwards requests to them. What is Nginx acting as?",
      options: [
        "A forward proxy",
        "A reverse proxy",
        "A NAT gateway",
        "A DNS resolver",
      ],
      correct: 1,
      why: "It acts on behalf of the servers and clients think it is the server, which is a reverse proxy. A forward proxy acts for clients reaching out to the internet. NAT rewrites addresses at layer 3 without terminating TLS or reading requests.",
    },
    {
      id: "cn-mcq-sse",
      lesson: "cn-scale",
      q: "You need to push a one way stream of text updates from server to browser over plain HTTP, with automatic reconnect built in. What fits best?",
      options: [
        "WebSockets",
        "Short polling",
        "A UDP socket from the browser",
        "Server-Sent Events",
      ],
      correct: 3,
      why: "SSE is a long lived HTTP response of text events, one way from server to client, and the browser's EventSource reconnects on its own. WebSockets would work but are two way and you build reconnect yourself. Short polling is wasteful, and browsers cannot open raw UDP sockets.",
    },
    {
      id: "cn-mcq-ws-upgrade",
      lesson: "cn-scale",
      q: "How does a WebSocket connection begin?",
      options: [
        "With an HTTP request carrying Upgrade: websocket, answered by 101 Switching Protocols",
        "With a separate UDP handshake on port 8080",
        "With a DNS record that marks the server as WebSocket capable",
        "With a 301 redirect to a ws:// URL",
      ],
      correct: 0,
      why: "The client sends a normal HTTP GET with Upgrade and Connection headers, the server replies 101, and the same TCP connection then carries WebSocket frames. There is no UDP, no special DNS record and no redirect involved.",
    },
  ],
};

export default TRACK;
