import { z } from "zod";

// Disable Zod v4 JIT compilation (`new Function`) so strict CSP (`script-src 'self'`)
// does not report or block security policy violations.
z.config({ jitless: true });
