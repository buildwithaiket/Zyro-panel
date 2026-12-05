# Zyro Panel

**Game server management, without the busywork.**

Zyro Panel is a free-to-download control panel for deploying, managing, and monitoring dedicated game servers from one modern web interface.

## What it can do

- Create, start, stop, restart, and monitor game servers
- View live console output, logs, player counts, and resource usage
- Manage server files, backups, and restores
- Install supported games and manage mods
- Schedule recurring tasks
- Configure containers, ports, and server access
- Manage users and permissions
- Monitor the host machine

## Supported games

The panel includes support for Minecraft Java and Bedrock, Counter-Strike 2, Hytale, Palworld, Project Zomboid, Rust, Valheim, and Garry's Mod. The LinuxGSM catalogue and external Docker images provide additional options.

## Download and installation

Zyro Panel is intended to be distributed as a free downloadable release. Release packages and installation instructions will be published through the official Zyro download channel.

For a prepared Zyro Panel installation bundle on a supported Linux host, run:

```bash
sudo bash ./deploy/install.sh
```

The installer requires administrative shell access, Docker support, and a domain pointed at the server for HTTPS setup. Consult the documentation included with the release package before installing on a production host.

## Support

For product support and enquiries: [contact_aniket.banerjee@gmail.com](mailto:contact_aniket.banerjee@gmail.com).

## Product and source distribution

Zyro Panel is distributed as a free download. The Zyro Panel source repository is not publicly distributed.

This project is based on OVHcloud Game Panel and includes software and modifications subject to the Apache License 2.0. The upstream license and attribution notices are retained. Review the [LICENSE](LICENSE) file and the notices included with each distribution.

Zyro Panel is an independent project and is not affiliated with or endorsed by OVHcloud.
