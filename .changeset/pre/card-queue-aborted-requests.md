---
"skycrypt-frontend": patch
---

Stop disconnected requests from holding a place in the stats card render queue, where they caused other card requests to fail with a 503.
