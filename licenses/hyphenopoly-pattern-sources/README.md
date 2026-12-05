# Corresponding source for the bundled hyphenation patterns

The npm archive includes the source inputs for ten Hyphenopoly 2.6.1 pattern files. The Hungarian pattern source is available here under the Mozilla Public License 1.1. The other nine language patterns listed below have LaTeX Project Public License notices. Each `.lic.txt` retains the notice that Hyphenopoly embedded in the corresponding binary. The applicable terms remain attached to each pattern. [MPL 1.1](MPL-1.1.txt) · [LPPL 1.3c](LPPL-1.3c.txt) · [Engine and converter MIT license](../HYPHENOPOLY-MIT.txt)

| License | Pattern files                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------ |
| MPL 1.1 | `hu.hpb`                                                                                         |
| LPPL    | `ca.hpb`, `el-monoton.hpb`, `it.hpb`, `nl.hpb`, `ru.hpb`, `sv.hpb`, `th.hpb`, `tr.hpb`, `uk.hpb` |

The Vue package includes the upstream HPB payloads byte for byte. The Hyphenopoly conversion stores the character mappings, hyphenation patterns, exceptions, minimum word lengths, and notices in HPB format. The three input files per language are unchanged copies from the pinned TeX Hyphenation Project's `hyph-utf8` distribution. The Hungarian TeX source is included as `hyph-hu.tex`. The complete original TeX works and the converter are available from the pinned upstream revisions. [Complete TeX source tree](https://github.com/hyphenation/tex-hyphen/tree/45c8fadf4e3666e03ec10f3989e3e3e752820074) · [TeX source archive](https://github.com/hyphenation/tex-hyphen/archive/45c8fadf4e3666e03ec10f3989e3e3e752820074.tar.gz) · [Hyphenopoly converter](https://github.com/mnater/Hyphenopoly/blob/4ff2d6485f90d3e5be691ca4ad512a386f48abf6/tools/tex2hpb.js)

`manifest.json` records the compiler inputs and SHA-256 checksums. `pnpm check:package` rebuilds each HPB file with the included converter and checks the bytes against the built package. To use the converter separately, copy `tex2hpb.cjs.txt` to `tex2hpb.cjs`, prefix the `.pat.txt` input with the two digits from `minima` followed by a newline, and invoke `node tex2hpb.cjs license.txt characters.txt patterns.txt exceptions.txt output`. The converter writes `output.hpb`.
