# 2023: English names, React 18 and Redux Toolkit

The dependencies from 2018 were five years old. The components and variables were renamed in English, React, React Redux and `react-scripts` were upgraded, and the Redux code moved to Redux Toolkit slices. `yarn.lock` was removed, leaving npm and `package-lock.json` alone.

Last commit: `59102ea` (2023-08-06).

| Figure                                                             | Before                                     | After                                                |
| ------------------------------------------------------------------ | ------------------------------------------ | ---------------------------------------------------- |
| Stack                                                              | `react-scripts` 1.1.4, React 16.3, Redux 4 | `react-scripts` 5.0.1, React 18.2, Redux Toolkit 1.9 |
| Install time (`npm ci`)                                            | 4.19 s                                     | 4.90 s                                               |
| Build time (`npm run build`)                                       | 2.32 s                                     | 4.56 s                                               |
| JavaScript, raw / gzipped                                          | 162,560 B / 50,222 B                       | 187,013 B / 60,650 B                                 |
| CSS, raw / gzipped                                                 | 2,689 B / 1,024 B                          | 2,417 B / 992 B                                      |
| Direct dependencies                                                | 6                                          | 10                                                   |
| `npm audit` vulnerable packages (low / moderate / high / critical) | 15 / 74 / 109 / 106 (304)                  | 14 / 48 / 34 / 6 (102)                               |
| Tests                                                              | 0                                          | 0                                                    |
| Lighthouse                                                         | not measured                               | not measured                                         |

Decision: [0004. Move the Redux code to Redux Toolkit](../decisions/0004-move-to-redux-toolkit.md)
