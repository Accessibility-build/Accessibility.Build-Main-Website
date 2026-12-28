// Pinned inputs for the dataset behind /research/wcag-automation-coverage.
//
// Every engine is read at one exact version. npm packages are checked against
// the sha512 integrity value the registry publishes for that version, and files
// taken from GitHub are fetched by commit hash, not by a tag that could move.
// To move an engine to a newer release: change its entry here, run extract.mjs,
// then run verify.mjs --write and read what changed before committing the JSON.
//
// `published` is the day the version was published to npm (for Lighthouse, the
// day of its GitHub release, which is the same day as its npm publish). That is
// the day the version could first be installed. A project's changelog can carry
// an earlier date: axe-core's entry for 4.14.1 is dated four days before the
// package was published, and the script records that date next to this one.
//
// Two inputs cannot be pinned. WebAIM serves WAVE's item documentation and help
// page without a version, so the script records the day each was read and a
// sha256 of the item documentation instead.

export const SOURCES = {
  axe: {
    package: "axe-core",
    version: "4.14.1",
    published: "2026-11-16",
    integrity: "sha512-FHfa+lmNjQZfJz1q8wKqIDwC6DExcHt/pkjNQb09a3NPjCKg2rhu5qb2S4r76ASyFNNtuFooJpZe37OgudVGtQ==",
    licence: "MPL-2.0",
    repo: "dequelabs/axe-core",
    tag: "v4.14.1",
    commit: "c3f48c6357ceafa6677492091adbf89a72cad527",
  },
  lighthouse: {
    package: "lighthouse",
    version: "13.9.1",
    published: "2026-12-19",
    licence: "Apache-2.0",
    repo: "GoogleChrome/lighthouse",
    tag: "v13.9.1",
    commit: "a6af78fa879885587475882d2edf82eee641e5dc",
    // Google's page for people: audits and weights. Used by verify.mjs.
    scoringPage: "https://developer.chrome.com/docs/lighthouse/accessibility/scoring",
  },
  wave: {
    url: "https://wave.webaim.org/api/docs?format=json",
    itemUrl: "https://wave.webaim.org/api/docs?id=",
    // The same documentation as a page for people, which WAVE's help links to.
    docsPage: "https://wave.webaim.org/api/docs?format=html",
    helpUrl: "https://wave.webaim.org/help",
    termsUrl: "https://wave.webaim.org/terms",
    // The words in WAVE's help that decide how its item types are counted: features "should be
    // verified", and the other icons mark things "you should look at". The script stops if either
    // phrase is no longer on the page, so the classification is looked at again.
    helpPhrases: ["though these should be verified", "highlight other elements that you should look at"],
    licence: "WAVE is © WebAIM. WAVE's terms of use (https://wave.webaim.org/terms) ask for WebAIM's permission before WAVE data is redistributed, so WAVE's items are not offered in this site's downloads.",
  },
  ibm: {
    package: "accessibility-checker-engine",
    version: "4.0.36",
    published: "2026-12-11",
    integrity: "sha512-rsEmKuzJmHQ2f6feiRsPUJ9QewvnOpnneXlcpf35QMWFScv7lpC42D6vQFW5a9oBRZJD3vY8FD6+OEgTTnJ15Q==",
    licence: "Apache-2.0",
    repo: "IBMa/equal-access",
    tag: "4.0.36",
    commit: "0e8104c8ebdbfd7f909c2b7966bbfdeb292d2bfd",
    // The rule set the matrix reads. "IBM_Accessibility" is what the checker runs
    // unless told otherwise; rules it rates differently are recorded per rule.
    policy: "WCAG_2_2",
    defaultPolicy: "IBM_Accessibility",
    // Where IBM defines its three result types, and the list it publishes for people.
    definitionsFile: "accessibility-checker-extension/src/ts/docs/UsingACApp.tsx",
    checkerReadme: "accessibility-checker/src/README.md",
    publicList: "https://able.ibm.com/rules/archives/latest/doc/rules.html",
  },
  htmlcs: {
    // The fork of Squiz's HTML_CodeSniffer that Pa11y loads.
    package: "@pa11y/html_codesniffer",
    version: "2.6.0",
    published: "2026-01-14",
    integrity: "sha512-BKA7qG8NyaIBdCBDep0hYuYoF/bEyWJprE6EEVJOPiwj80sSiIKDT8LUVd19qKhVqNZZD3QvJIdFZ35p+vAFPg==",
    licence: "BSD-3-Clause",
    repo: "pa11y/HTML_CodeSniffer",
    tag: "2.6.0",
    commit: "bf21b986d6a52d5c865fd305a061310c7d25b931",
    // The standard taken as the default run. Pa11y's own default is read from its source below.
    defaultStandard: "WCAG2AA",
    // Squiz's table for people. Used by verify.mjs.
    standardsTable: "https://squizlabs.github.io/HTML_CodeSniffer/Standards/WCAG2/",
  },
  // Pa11y, the tool that runs HTML_CodeSniffer by default. Read for its defaults only.
  pa11y: {
    package: "pa11y",
    version: "10.0.0",
    published: "2026-08-28",
    repo: "pa11y/pa11y",
    tag: "10.0.0",
    commit: "920ad865270220336cee3186ff664aec8ddbc094",
  },
  // Squiz's own package, for comparison with the fork.
  htmlcsUpstream: {
    package: "html_codesniffer",
    version: "2.5.1",
    published: "2020-04-13",
    integrity: "sha512-vcz0yAaX/OaV6sdNHuT9alBOKkSxYb8h5Yq26dUqgi7XmCgGUSa7U9PiY1PBXQFMjKv1wVPs5/QzHlGuxPDUGg==",
  },
  alfa: {
    package: "@siteimprove/alfa-rules",
    version: "0.121.0",
    published: "2026-12-04",
    integrity: "sha512-QWeDzTMinWB9xTuO262qKy5GyWUGYkzNsLo1CdKt8Y92bCCYssAZJ26BVz5cixrlMMl1NlakGNLGyA2yFCEf6Q==",
    licence: "MIT",
    repo: "Siteimprove/alfa",
    tag: "v0.121.0",
    commit: "7ec50bb4184834f219b8a57a07d777db536a0da3",
    rulePage: "https://alfa.siteimprove.com/rules/",
  },
  act: {
    repo: "w3c/wcag-act-rules",
    commit: "e7ce9f1f7c240de9f359bf220f2ac7d5bf0da020",
    commitDate: "2026-12-27",
    path: "wcag-mapping.json",
    // W3C's record of running Alfa with nobody answering its questions.
    alfaImplementation: "_data/wcag-act-rules/implementations/alfa.json",
    page: "https://www.w3.org/WAI/standards-guidelines/act/rules/",
    licence: "W3C Document License",
    licenceUrl: "https://www.w3.org/copyright/document-license-2023/",
  },
  // Cross-check only (verify.mjs): the rule descriptions of the axe-core version installed here.
  axeInstalledDocs: { repo: "dequelabs/axe-core", tag: "v4.11.0", commit: "7dc4242c8cc6a321a97af22e5bb819f64fd86e16" },
}

export const npmTarballUrl = ({ package: name, version }) =>
  `https://registry.npmjs.org/${name}/-/${name.split("/").pop()}-${version}.tgz`

export const rawUrl = ({ repo, commit }, file) => `https://raw.githubusercontent.com/${repo}/${commit}/${file}`

export const treeUrl = ({ repo, tag, commit }, file = "") => `https://github.com/${repo}/${file ? "blob" : "tree"}/${tag ?? commit}${file ? `/${file}` : ""}`
