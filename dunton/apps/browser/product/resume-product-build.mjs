import { resumeProductBuild, parseBuildProductArguments } from './build-product.mjs';

try {
  const options = parseBuildProductArguments(process.argv.slice(2));
  await resumeProductBuild({
    packagingRoot: options['packaging-root'],
    architecture: options.architecture,
    artifactDir: options['artifact-dir'],
    applicationInput: options['application-input'],
    applicationEvidence: options['application-evidence'],
  });
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
