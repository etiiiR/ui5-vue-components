# Copyright and licence review

This review covers the three packages `@ui5-vue/core`, `@ui5-vue/odata` and `@ui5-vue/components` (this repository, including Storybook and the CAP demo service). It records what the packages contain from SAP and other third parties, under which licence, and how that was verified before the public release on 5 December 2026.

This is an engineering review, not legal advice.

## Summary

- The project's own code is released under the Apache License 2.0. [License](../LICENSE) · [Notice](../NOTICE)
- Bundled SAP material comes only from Apache-2.0 sources: OpenUI5 1.153.0 and SAP Theming Base Content 11.35.1. It keeps its copyright headers and is listed in `NOTICE` and `THIRDPARTY.md`.
- No material from the proprietary SAPUI5 libraries (`sap.ui.comp`, `sap.fe`, `sap.suite`, `sap.ushell`) was found in the source, styles or texts. The controls named after those libraries reimplement their public API and behaviour.
- The SAP Business Suite icon font, the SAPUI5 reference snapshot and all employer or customer specific material are excluded from the source tree.
- SAP names appear only to describe compatibility. Each README, `NOTICE` and `THIRDPARTY.md` carries a trademark disclaimer stating that the project is not affiliated with or endorsed by SAP.

## Legal background

In SAS Institute, the Court of Justice of the EU distinguished a program’s functionality, programming language and data formats from the program’s expression under EU software copyright rules. This review uses that distinction when assessing compatibility and tracks the sources of distributed code, styles, icons, fonts, images and text. [Directive 2009/24/EC, Articles 1 and 4](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A32009L0024) · [CJEU C-406/10, SAS Institute](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A62010CJ0406)

The project therefore reuses UI5 control names, property names, defaults and DOM class names as an interface, writes its own implementation, and takes any expressive material only from SAP sources with an open licence.

- OpenUI5 is published by SAP under Apache-2.0. Redistribution is allowed if the licence and copyright notices are kept and modifications are marked. [OpenUI5 1.153.0 licence](https://github.com/UI5/openui5/blob/1.153.0/LICENSE.txt)
- SAP identifies SAPUI5 as the commercially licensed distribution. The project uses its public documentation and samples as behavioral references and sources the bundled SAP materials from the Apache-licensed distributions listed below. [SAPUI5 and OpenUI5 licensing](https://developers.sap.com/concepts/sapui5-vs-openui5/?embed=full) · [SAP Developer License Agreement](https://tools.hana.ondemand.com/developer-license-3_2.txt)
- SAP's trademarks are not licensed by Apache-2.0 (section 6). They may be used to describe compatibility but not as the project's brand or in a way that suggests endorsement.

## Inventory

| Material                                            | Source and licence                                                                                                                                                        | Treatment                                                                                                                                                                                                                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Horizon Light, Dark, HCB and HCW stylesheets        | OpenUI5 1.153.0 SDK, Apache-2.0                                                                                                                                           | Bundled with SAP's copyright headers. Every one of the 12,556 selectors in `sap_horizon.css` exists in the OpenUI5 1.153.0 library stylesheets. Font declarations, loader metadata and invalid selectors were removed. [Refresh script](../scripts/fetch-ui5-themes.mjs) |
| `SAP-icons` and `SAP-icons-TNT` fonts, theme images | OpenUI5 1.153.0, Apache-2.0                                                                                                                                               | Bundled unmodified.                                                                                                                                                                                                                                                      |
| Business Suite icon font                            | SAPUI5                                                                                                                                                                    | Excluded. The package and source checks reject it.                                                                                                                                                                                                                       |
| 72 and 72Mono webfonts                              | SAP Theming Base Content 11.35.1 on npm, Apache-2.0                                                                                                                       | Bundled unmodified and verified by SHA-256. [Checksums](../licenses/SAP-THEMING-FONT-SOURCES.json)                                                                                                                                                                       |
| Illustrations                                       | OpenUI5 CDN                                                                                                                                                               | Loaded at runtime from `sdk.openui5.org`, not redistributed.                                                                                                                                                                                                             |
| Control texts and translations                      | OpenUI5 resource bundles (`sap.m`, `sap.ui.core`, `sap.ui.mdc`, `sap.f`, `sap.uxap`, `sap.tnt`, `sap.ui.table`, `sap.ui.unified`), Apache-2.0, plus project-written texts | Generated from the pinned bundles where OpenUI5 has an equivalent, otherwise written for this project.                                                                                                                                                                   |
| Control metadata (API names and defaults)           | OpenUI5 1.153.0 public API                                                                                                                                                | Reproduced as an interface. Comments point to the OpenUI5 source.                                                                                                                                                                                                        |
| Locale data                                         | Unicode CLDR 48 through OpenUI5                                                                                                                                           | Unicode licence included.                                                                                                                                                                                                                                                |
| Sample data                                         | OpenUI5 demo kit fixtures, Apache-2.0                                                                                                                                     | Provenance in `src/data/README.md`.                                                                                                                                                                                                                                      |
| DOMPurify, VueUse, Hyphenopoly                      | Apache-2.0, MIT, MIT and pattern licences                                                                                                                                 | Notices in `licenses/`.                                                                                                                                                                                                                                                  |
| CAP demo service (`cap/`)                           | Project code. Depends on `@sap/cds` under the SAP Developer License                                                                                                       | Development tool only. `@sap/cds` is installed by the developer and never redistributed.                                                                                                                                                                                 |

## Checks performed for the release

1. **Proprietary SAPUI5 texts.** The English and German message bundles of `sap.ui.comp`, `sap.fe.core`, `sap.fe.macros`, `sap.fe.templates`, `sap.suite.ui.commons`, `sap.suite.ui.microchart` and `sap.ui.generic.app` were compared with all three source trees. 1,172 distinctive strings occur only in those bundles and not in OpenUI5. Twenty-two matches were found. All but one are short generic phrases such as "Please try again later." or texts that also exist in OpenUI5 with a typographic apostrophe. The one SAP Fiori elements specific label, "All (Hiding Drafts)", was replaced with "All (Without Drafts)". The other draft filter labels ("Own Draft", "Unchanged" and similar) are short functional terms. Their translations differ from SAP's.
2. **Proprietary SAPUI5 styles.** Local stylesheets and Vue style blocks (1,358 rules) were compared with the Horizon stylesheets of `sap.ui.comp`, `sap.suite.ui.commons`, `sap.suite.ui.microchart` and `sap.ushell`. There were no identical rules and no shared declaration blocks.
3. **Code.** The source was compared line by line with `sap.ui.comp` (FilterBar, SmartFilterBar, ValueHelpDialog, VariantManagement, SmartVariantManagement, SmartTable, NavigationPopoverHandler, SemanticObjectController), `sap.fe` draft and table helpers, and 57 `sap.m` and `sap.ui.core` modules. No shared line of 45 characters or more was found.
4. **Bundled theme.** Every selector of the bundled Horizon stylesheet was matched against the OpenUI5 1.153.0 library stylesheets downloaded from `sdk.openui5.org`.
5. **Repository checks.** `pnpm check:source ../ui5-vue-core ../ui5-vue-odata .` and `pnpm check:package` in each repository scan tracked files and built archives for private inputs, company endpoints, excluded fonts and missing notices, and verify font and Hyphenopoly hashes.

## Storybook distribution

Static Storybook builds include the project and OpenUI5 notices, the component asset licenses and Hyphenopoly corresponding source, and the notices from the installed Core and OData packages. Vite lists the dependencies it bundles into the preview in `licenses/preview-dependencies.md`.

The Storybook manager ships Storybook's MIT license and the SIL Open Font License 1.1 for its four Nunito Sans webfonts in `licenses/storybook/`. The embedded font metadata identifies the Nunito Sans Project Authors and the same license. [Storybook license](https://github.com/storybookjs/storybook/blob/v10.6.1/LICENSE) · [Nunito Sans license](https://github.com/google/fonts/blob/main/ofl/nunitosans/OFL.txt)

## Changes made for the release

- Selected Apache-2.0 for the project code. Added `LICENSE` and `NOTICE` to all three repositories and archives, and set `license`, `author`, `repository`, `homepage` and `bugs` in each `package.json`. Removed `private: true`.
- Added a trademark section to each README and to `NOTICE`.
- Replaced the SAP Fiori elements label "All (Hiding Drafts)".
- Replaced the default Shell logo alt text "SAP logo" with "Logo", because a consumer's own logo is not SAP's.
- Removed "Vue meets SAPUI5" from the project logo and replaced the missing `/sap-logo.svg` in the SplitApp story with the project logo.
- Reworded package descriptions and comments that described the code as "reverse engineered from SAPUI5" or as taken from "the pinned SAPUI5 source". The metadata in question is the public API of OpenUI5 libraries.
- Rebuilt the vendored `@ui5-vue/core` and `@ui5-vue/odata` archives so they carry the new licence files.

## Release notes and remaining considerations

- **Clean history.** These public repositories start from a single root commit of the reviewed tree. Files removed during the review (a SAPUI5 reference snapshot, font binaries and customer-specific demo data) are not part of their history.
- **Package names.** `@ui5-vue/*` and "Vui5" describe compatibility, and many community projects use "UI5" in this way. SAP could still object to a name that resembles its own brand. A name without "UI5" carries the lowest risk.
- **Pixel tests.** The `test:*-pixels` scripts load SAPUI5 from SAP's CDN at test time for visual comparison. That is use, not redistribution, but those scripts should not be run in public CI without accepting SAP's terms for the CDN.

## Upstream notices

- [OpenUI5 1.153.0 licence](https://github.com/UI5/openui5/blob/1.153.0/LICENSE.txt)
- [OpenUI5 1.153.0 third-party inventory](https://github.com/UI5/openui5/blob/1.153.0/THIRDPARTY.txt)
- [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0)
