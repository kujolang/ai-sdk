# Multipart request performance

Registered multipart operations now build their wire body from joined form parts without serializing the payload as JSON first. Field validation, ordering, per-part encoding, byte limits and the final boundary retain their existing behavior.

Five alternating samples built and inspected a request with 48 synthetic text fields through an injected transport on Kujo 1.10.0 and Intel macOS. Against baseline c2d0660d7e81e5389392f255f206c4a23660432a, the median fell from 63.85 ms to 13.83 ms, a 78.3% reduction. All ten 387,222-byte request bodies had identical SHA-256 hashes after normalization of the randomly generated boundary. Timing includes request preparation and the fixture's request inspection. It excludes any external service work.

The complete pinned Kujo 1.6.0 gate passed 211 checks, including the new exact wire-format case with multibyte text. The 1.10.0 release gate and updated provider ecosystem suite also passed. Supply-chain policy checks passed.
