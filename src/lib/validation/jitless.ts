import { z } from "zod";

/**
 * A strict script policy reports zod's speed-up probe (it tries `new Function`) as a violation in
 * the browser. Switching the speed-up off there removes the report. The server keeps the fast parser.
 * Every file that imports zod also imports this one, so it runs before any schema is made.
 */
if (typeof window !== "undefined") z.config({ jitless: true });
