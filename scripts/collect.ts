/**
 * Runs the AI collector once from the terminal (useful for testing).
 *   npm run collect
 */
import { runPipeline } from "../src/lib/pipeline";

runPipeline("manual").then(
  (result) => {
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  },
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
