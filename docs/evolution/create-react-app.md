# 2018: a Create React App with Redux, on GitHub Pages

The calculator was generated with Create React App, split into components, then wired to a Redux store. A manual `npm run deploy` published the build to GitHub Pages with the `gh-pages` package. The project had no test and no CI.

Last commit: `ba770d8` (2018-04-27).

| Figure                                                             | Before     | After                                      |
| ------------------------------------------------------------------ | ---------- | ------------------------------------------ |
| Stack                                                              | no project | `react-scripts` 1.1.4, React 16.3, Redux 4 |
| Install time (`npm ci`)                                            | no project | 4.19 s                                     |
| Build time (`npm run build`)                                       | no project | 2.32 s                                     |
| JavaScript, raw / gzipped                                          | no project | 162,560 B / 50,222 B                       |
| CSS, raw / gzipped                                                 | no project | 2,689 B / 1,024 B                          |
| Direct dependencies                                                | no project | 6                                          |
| `npm audit` vulnerable packages (low / moderate / high / critical) | no project | 15 / 74 / 109 / 106 (304)                  |
| Tests                                                              | no project | 0                                          |
| Lighthouse                                                         | no project | not measured                               |

Decisions:

- [0001. Bootstrap the app with Create React App](../decisions/0001-bootstrap-with-create-react-app.md)
- [0002. Manage the calculator state with Redux](../decisions/0002-manage-state-with-redux.md)
- [0003. Deploy the demo to GitHub Pages with gh-pages](../decisions/0003-deploy-to-github-pages-with-gh-pages.md)
