# STOCH-EPIC: Stochastic Dengue Epidemic Simulator

An undergraduate educational project implementing a stochastic host–vector dengue model using an Euler–Maruyama diffusion approximation.

## Run locally

1. Download and extract the ZIP file.
2. Open `index.html` in a modern browser.
3. An internet connection is required to load Chart.js from its CDN.

## Publish using GitHub Pages

1. Sign in to GitHub and create a new public repository named `stoch-epic`.
2. Upload all extracted files and folders, preserving their structure.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then save.
6. Wait for GitHub Pages to publish. The site URL will appear in the Pages settings.

## Model and assumptions

The model contains human compartments S_h, E_h, I_h, R_h and mosquito compartments S_v, E_v, I_v. Mosquito recruitment is seasonal. Transmission is represented by a diffusion approximation with paired Brownian increments in susceptible and exposed compartments.

The stochastic infection-flow coefficient is proportional to `sqrt(force of infection)`, consistent with a chemical-Langevin-style approximation of random infection events. `sigma` scales this transmission noise.

This is a teaching prototype. The numerical non-negativity safeguards are practical approximations and do not establish positivity of the continuous SDE. The parameter values are illustrative and are not calibrated to Indian dengue surveillance data. The model omits spatial structure, age, serotypes, immunity waning, explicit mosquito age structure, and detailed vector-control dynamics. It must not be used for clinical or operational public-health decisions.

## Suggested learning experiments

- Set `sigma = 0` to remove stochastic transmission noise.
- Increase `sigma` and compare trajectories.
- Change seasonal amplitude `eta`.
- Change mosquito mortality `mu_v` to explore a simple vector-control proxy.
- Run Monte Carlo simulations and compare the median and 10th–90th percentile band.
- Repeat with smaller time steps to examine numerical sensitivity.

## Files

- `index.html`: page structure and mathematical explanation
- `css/style.css`: styling
- `js/model.js`: random number generator, SDE solver and Monte Carlo routine
- `js/app.js`: controls, charts, metrics and CSV export
