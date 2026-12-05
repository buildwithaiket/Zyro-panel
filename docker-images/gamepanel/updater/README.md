# Zyro Panel Updater Image

This directory contains the local one-shot updater image used by Zyro Panel. It is built from the private release bundle on the customer's host and is not pulled from a public container registry.

## Purpose

The updater:
- authenticates to the Zyro distribution gateway using the installation token;
- downloads the selected private release asset;
- takes a timestamped backup before changing application sources;
- synchronizes application sources and runs deploy migrations;
- builds the next local updater image;
- rebuilds and restarts the Docker Compose stack;
- waits for the panel to become healthy;
- records its run log and update-job status in SQLite.

## Runtime requirements

The updater is launched with the panel installation directory mounted into the container and the host Docker socket mounted at `/var/run/docker.sock`.

Required environment variables:
- `GP_UPDATE_JOB_ID`
- `GP_UPDATE_VERSION`
- `GP_UPDATE_FROM_VERSION`
- `GP_UPDATE_TAG`
- `GP_DISTRIBUTION_API_URL`
- `GP_INSTALLATION_ID`
- `GP_INSTALLATION_TOKEN`

The installation token is passed only to the updater container and is never included in release metadata or download URLs.
