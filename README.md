# Zyro Panel

**Minecraft server hosting, managed from one control panel.**

Zyro Panel is the private management platform for our own Minecraft server-hosting infrastructure. It provides the control plane we use to create, operate, monitor, and support customer game servers.

## Current capabilities

- Create, start, stop, restart, and monitor game servers
- View live console output, logs, player counts, and resource usage
- Manage server files, backups, and restores
- Install supported games and manage mods
- Schedule recurring tasks
- Configure containers, ports, and server access
- Manage customer accounts, users, and permissions
- Monitor the host machine

Minecraft Java and Bedrock are the primary hosting targets. Other game integrations remain available in the codebase where useful.

## Hosting-business scope

The current deployment is a **single-node operator control panel**. It includes manual user creation, per-server access permissions, server lifecycle controls, monitoring, files, backups, and game installation.

The following hosting-business systems are not implemented yet and must not be treated as available: customer self-registration or checkout, paid plans, automated billing and renewals, payment-gateway integration, plan-based CPU/RAM/storage/backup quotas, automated node provisioning, multi-node scheduling, and customer support/ticket workflows. Until those are built and tested, customer onboarding and billing must be handled manually by the operator.

## Deployment

Zyro Panel is deployed directly from this private repository to infrastructure we control. There is no customer licence activation, distribution gateway, or external release service.

On a supported Linux host with the repository checked out, run:

```bash
sudo bash deploy/install.sh
```

The installer configures Docker and Compose, prepares the application directories, builds the panel services, and starts the stack. It requires administrative shell access, a supported Linux distribution, a public domain pointed at the host, and ports 80 and 443 available for HTTPS setup.

For an existing installation, update the source checkout and run:

```bash
sudo bash deploy/update.sh
```

Keep the repository private and grant server access only to trusted operators.

## Project model

Zyro Panel is internal infrastructure for our own Minecraft server-hosting business. Customer access is managed through panel accounts and permissions, not software licences.

The project is based on OVHcloud Game Panel and retains applicable upstream licence and attribution notices. See [LICENSE](LICENSE). Zyro Panel is an independent project and is not affiliated with or endorsed by OVHcloud.
