# guygoresh.com DNS backup (taken 2026-12-13, before any change)

Registrar/DNS: GoDaddy (Guy's second GoDaddy account). Nameservers ns23/ns24.domaincontrol.com.
Domain forwarding was ON: guygoresh.com -> https://www.instagram.com/guy.goresh/

| Type | Name | Data | TTL |
|---|---|---|---|
| A | @ | 15.197.225.128 (GoDaddy forwarding) | 1 Hour |
| A | @ | 3.33.251.168 (GoDaddy forwarding) | 1 Hour |
| NS | @ | ns23.domaincontrol.com. | 1 Hour |
| NS | @ | ns24.domaincontrol.com. | 1 Hour |
| CNAME | www | guygoresh.com. | 1 Hour |
| CNAME | _domainconnect | _domainconnect.gd.domaincontrol.com. | 1 Hour |
| SOA | @ | Primary nameserver ns23.domaincontrol.com. | 1 Hour |
| TXT | @ | google-site-verification=-sbSbS_WoFkZiHQ2XVERwW3I6EoJ8cYjQ73KkxKAOos | 1 Hour |
| TXT | _dmarc | v=DMARC1; p=reject; adkim=r; aspf=r; rua=mailto:dmarc_rua@onsecureserver.net; | 1 Hour |

Rollback: remove the website A/CNAME records added at launch, restore the two A records above and turn domain forwarding to Instagram back on.
