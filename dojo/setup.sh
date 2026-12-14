#!/bin/bash
# Builds the Dojo inside a fresh container: the same script runs on Fedora (dnf5/rpm 6)
# and AlmaLinux (dnf4/rpm 4), so both systems end up with the same packages,
# the same Transaction history sequence and the same planted anomalies.
set -euo pipefail

export SOURCE_DATE_EPOCH=1767225600 # 2026-01-01T00:00:00Z
DOJO_REPO=/srv/dojo-repo
BUILD_DEFINES=(
  --define "_topdir /root/rpmbuild"
  --define "_buildhost dojo.example"
  --define "use_source_date_epoch_as_buildtime 1"
  --define "clamp_mtime_to_source_date_epoch 1"
  --define "_binary_payload w9.gzdio"
)

# Container images ship without docs and weak deps; the Dojo wants defaults.
sed -i -E '/^(tsflags|install_weak_deps)=/d' /etc/dnf/dnf.conf

# Tools needed to forge the Dojo packages (this becomes the first transaction).
dnf -y -q install rpm-build createrepo_c >/dev/null 2>&1

# Forge packages.
for spec in shuriken whetstone dojo-scroll smoke-bomb dark-scroll; do
  rpmbuild -bb "${BUILD_DEFINES[@]}" "/dojo/specs/$spec.spec" >/dev/null 2>&1
done
rpmbuild -bb "${BUILD_DEFINES[@]}" --define "katana_version 1.0" /dojo/specs/katana.spec >/dev/null 2>&1
rpmbuild -bb "${BUILD_DEFINES[@]}" --define "katana_version 2.0" /dojo/specs/katana.spec >/dev/null 2>&1

mkdir -p "$DOJO_REPO"
cp /root/rpmbuild/RPMS/noarch/*.rpm "$DOJO_REPO/"
createrepo_c -q "$DOJO_REPO"

# The Dojo only knows its own repository from now on.
# (dnf5 on Fedora also reads /usr/share/dnf5/repos.d; restrict both to /etc/yum.repos.d.)
sed -i -E '/^\[main\]/a reposdir=/etc/yum.repos.d' /etc/dnf/dnf.conf
shopt -s nullglob
for f in /etc/yum.repos.d/*.repo; do
  sed -i -E 's/^enabled\s*=.*/enabled=0/' "$f"
done
shopt -u nullglob
cat > /etc/yum.repos.d/dojo.repo <<EOF
[dojo]
name=The Dojo
baseurl=file://$DOJO_REPO
enabled=1
gpgcheck=0
EOF

# Unsigned Dojo packages must be installable on rpm 6 as well.
mkdir -p /etc/rpm
echo '%_pkgverify_level digest' > /etc/rpm/macros.dojo

dnf -y -q clean all >/dev/null
dnf -y -q makecache >/dev/null

# The scripted Transaction history. rpm records SOURCE_DATE_EPOCH as the install time,
# so every Dojo install happens at a fixed moment of the story.
SOURCE_DATE_EPOCH=1768035600 dnf -y -q install katana-1.0 >/dev/null 2>&1   # 2026-01-10 09:00 UTC
SOURCE_DATE_EPOCH=1770865200 dnf -y -q install smoke-bomb >/dev/null 2>&1   # 2026-02-12 03:00 UTC (!)
SOURCE_DATE_EPOCH=1773482400 dnf -y -q upgrade katana >/dev/null 2>&1       # 2026-03-14 10:00 UTC
SOURCE_DATE_EPOCH=1774008000 dnf -y -q install dojo-scroll >/dev/null 2>&1  # 2026-03-20 12:00 UTC
dnf -y -q remove whetstone >/dev/null 2>&1

# Planted anomalies, revealed by rpm -V.
echo 'mode = berserk' >> /etc/katana.conf
chmod 0777 /usr/bin/smoke-bomb
rm -f /usr/share/shuriken/stars

# A package file of the Dependency Hell Clan, left on the doorstep.
cp "$DOJO_REPO"/dark-scroll-6.6.6-1.noarch.rpm /root/
cp "$DOJO_REPO"/katana-2.0-1.noarch.rpm /root/

echo "Dojo ready"
