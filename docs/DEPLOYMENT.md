# Deployment

**English** | [Español](DEPLOYMENT.es.md)

How the public demo is deployed on a free Oracle Cloud server, and how to update it. The same steps work on any Ubuntu 24.04 server with Docker, ARM or x86, if the images are built for its architecture.

## How it is deployed

GitHub Actions builds two Docker images for arm64 and publishes them to the GitHub Container Registry. The server pulls them and runs three containers with Docker Compose (`deploy/docker-compose.prod.yml`):

| Container | What it is | Reachable from |
|-----------|------------|----------------|
| `db` | PostgreSQL 16, with a persistent volume | Only the backend |
| `backend` | The Spring Boot application, in demo mode | Only the web server |
| `web` | Caddy: serves the built frontend, proxies `/api`, `/swagger-ui` and `/v3/api-docs` to the backend and gets the HTTPS certificate by itself | The internet, on ports 80 and 443 |

The data is disposable: the demo is reset every day and created again from scratch. If the server is lost, deploy again and the demo is back, with no backup to restore.

## What you need

- An Oracle Cloud account with the Always Free resources, and an SSH key pair.
- A host name that you can point to the server: your own domain, or a free subdomain from a service such as DuckDNS.
- The images published: merge the pull request to `main` and let the `images` workflow finish. Then, in GitHub, open each package (`incident-tracker-backend` and `incident-tracker-web`) and set its visibility to public: they contain no secrets, and the server does not need to log in to pull them.

## 1. Create the server

In the Oracle Cloud console, open *Compute → Instances → Create instance* (the names of the menus can vary) and choose:

- **Image**: Canonical Ubuntu 24.04, the version for Arm (aarch64).
- **Shape**: Ampere, `VM.Standard.A1.Flex`, with 1 OCPU and 6 GB of memory.
- **Networking**: create a new virtual cloud network with a public subnet, and assign a public IPv4 address.
- **SSH keys**: paste your public key.
- **Boot volume**: a custom size. 50 GB is plenty for this project. The 200 GB of Always Free block storage is shared by all the volumes of the account, and a volume can be enlarged later but never shrunk.

The Always Free allocation for Ampere A1 is 2 OCPUs and 12 GB of memory in total, so a second instance of the same size fits. If creating one fails with "out of host capacity", try again later or in another availability domain.

Connect with the default user of the Ubuntu image:

```bash
ssh -i ~/.ssh/<your-key> ubuntu@<public-ip>
```

## 2. Open the network

Oracle blocks everything that is not allowed. In *Networking → Virtual cloud networks → your network → Security → Security lists → Default*, add these ingress rules with source `0.0.0.0/0`: TCP port 80, TCP port 443 and UDP port 443 (HTTP/3). The SSH rule is already there: if your address does not change, you can restrict it to it.

## 3. Point a domain at the server

This guide uses a free DuckDNS subdomain. With a domain of your own the idea is the same: an `A` record that points the name to the public IP of the instance.

1. Sign in at duckdns.org with an account you already have (GitHub, Google...) and create a subdomain, for example `incident-tracker-demo`. Your host name will be `incident-tracker-demo.duckdns.org`.
2. In the *current ip* field of that subdomain, write the public IP of the instance and press *update ip*.
3. Keep the token that DuckDNS shows you private: whoever has it can change where your name points. You only need it again if the IP changes.

Check that the name resolves before the first start, because Caddy needs it to get the certificate:

```bash
dig +short <your-host-name>
```

The public IP of an instance should not change while the instance exists, so there is nothing to keep updated. Check it in the console after a restart, and if you ever create the instance again, update the IP in DuckDNS.

DuckDNS is on the Public Suffix List, so Let's Encrypt counts the certificates of each subdomain separately and you do not share the weekly limit with other users. It is a free service run by volunteers, and the demo depends on it: if it is down when the certificate has to be renewed, Caddy keeps trying, and renewals start weeks before the certificate expires.

## 4. Prepare the server

On the server, download and run the preparation script. It installs Docker, Compose and Git, downloads the project into `/opt/incident-tracker` and creates `deploy/.env` with random secrets:

```bash
curl -fsSLO https://raw.githubusercontent.com/joselfv1979/incident-tracker/main/deploy/setup-server.sh
bash setup-server.sh
```

Close the session and open it again, so the `docker` group applies, and set your host name in the configuration:

```bash
nano /opt/incident-tracker/deploy/.env
```

## 5. First start

```bash
cd /opt/incident-tracker/deploy
./deploy.sh
```

The backend takes a minute to start on one core. Follow the web server while it gets the certificate with `docker compose -f docker-compose.prod.yml logs -f web`. When it is ready:

1. `https://<your-host-name>` shows the login page, with the demo banner and the three buttons.
2. Entering as each role works, and the incident list has data.
3. `https://<your-host-name>/swagger-ui.html` shows the API documentation.
4. The rate limit is per client: after 20 wrong logins from your connection you get `429`, but a phone on mobile data is not affected.

## 6. Update and roll back

Every merge to `main` that changes the backend or the frontend publishes new images. To apply them on the server:

```bash
cd /opt/incident-tracker/deploy && ./deploy.sh
```

Every image also has a tag with the commit, such as `sha-1a2b3c4`, which is shown in the package page on GitHub. To go back to a previous version:

```bash
IMAGE_TAG=sha-1a2b3c4 ./deploy.sh
```

## 7. Operation and limits

Useful commands, from `/opt/incident-tracker/deploy`:

```bash
docker compose -f docker-compose.prod.yml ps                       # state and health
docker compose -f docker-compose.prod.yml logs -f backend          # logs
docker compose -f docker-compose.prod.yml restart backend          # restart one service
docker stats --no-stream                                           # memory and CPU
```

- **Idle instances can be reclaimed.** Oracle may stop an Always Free instance that stays idle: over 7 days, CPU, network and (on Ampere) memory all below 20 %. A demo with little traffic can match that. Upgrading the account to Pay As You Go avoids it and costs nothing while you stay inside the Always Free limits. If you do, create a budget with an alert in *Billing* so that you are told about any charge.
- **Stay inside the free allocation**: 2 OCPUs and 12 GB of memory for Ampere in total, and 200 GB of storage. Oracle has changed these numbers before: check the *Always Free Resources* page now and then.
- **Security updates** are installed automatically. Do not enable UFW: Docker manages the firewall rules of the containers it publishes.
- The daily reset is done by the application itself, at `DEMO_RESET_TIME` in `DEMO_ZONE`.

## Troubleshooting

- **The page does not load.** Check, in this order: that the name resolves to the IP of the instance, that the three ingress rules exist in the security list, and `docker compose -f docker-compose.prod.yml ps`. If all that is right, the firewall of the server may be blocking the ports. Oracle's Ubuntu images ship restrictive rules, and published Docker ports usually bypass them, but if you need to open the ports by hand, these rules last until the next reboot:

  ```bash
  sudo iptables -I INPUT 1 -p tcp --dport 80 -j ACCEPT
  sudo iptables -I INPUT 1 -p tcp --dport 443 -j ACCEPT
  ```

- **No certificate.** Read the logs of `web`. Usually the name does not resolve yet, or ports 80 and 443 are not reachable. Let's Encrypt limits how many certificates it issues per name each week, so do not delete the `caddy-data` volume.
- **`denied` or `unauthorized` when pulling the images.** The packages are still private: set them to public on GitHub.
- **The backend is `unhealthy`.** Read `logs backend`. The most common causes are a missing variable in `deploy/.env` or a database that is not ready yet.
