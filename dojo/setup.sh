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

# Tools needed to forge the Dojo packages, plus real distro packages for the hard tier
# (this becomes the first transaction). dnf4 needs dnf-plugins-core for `dnf download`;
# dnf5 has it built in.
EXTRA=(cpio openssh-server rpm-sign gnupg2 libcap)
rpm -q dnf5 >/dev/null 2>&1 || EXTRA+=(dnf-plugins-core)
dnf -y -q install rpm-build createrepo_c "${EXTRA[@]}" >/dev/null 2>&1

# Forge packages.
for spec in shuriken whetstone dojo-scroll smoke-bomb dark-scroll ninja-polish; do
  rpmbuild -bb "${BUILD_DEFINES[@]}" "/dojo/specs/$spec.spec" >/dev/null 2>&1
done
rpmbuild -bb "${BUILD_DEFINES[@]}" --define "katana_version 1.0" /dojo/specs/katana.spec >/dev/null 2>&1
rpmbuild -bb "${BUILD_DEFINES[@]}" --define "katana_version 2.0" /dojo/specs/katana.spec >/dev/null 2>&1

mkdir -p "$DOJO_REPO"
cp /root/rpmbuild/RPMS/noarch/*.rpm "$DOJO_REPO/"
# ninja-polish (Supplements: katana) joins the repo only after the scripted history,
# otherwise dnf would pull it in with katana and change the story.
rm -f "$DOJO_REPO"/ninja-polish-*.rpm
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

# The Clan slips ninja-polish in with plain rpm, so dnf history never sees it.
cp /root/rpmbuild/RPMS/noarch/ninja-polish-1.0-1.noarch.rpm "$DOJO_REPO/"
createrepo_c -q --update "$DOJO_REPO"
dnf -y -q clean all >/dev/null
dnf -y -q makecache >/dev/null
SOURCE_DATE_EPOCH=1774065600 rpm -i --quiet "$DOJO_REPO"/ninja-polish-1.0-1.noarch.rpm   # 2026-03-21 04:00 UTC

# The training-dummy (never in the repository, so dnf does not see it) gets one tampering
# per rpm -V flag. Installed with plain rpm at a fixed time before the story starts.
rpmbuild -bb "${BUILD_DEFINES[@]}" /dojo/specs/training-dummy.spec >/dev/null 2>&1
SOURCE_DATE_EPOCH=1767571200 rpm -i --quiet /root/rpmbuild/RPMS/noarch/training-dummy-1.0-1.noarch.rpm   # 2026-01-05 00:00 UTC
TD=/usr/share/dummy
keep_mtime() { touch -r "$1" /tmp/.mtime; "${@:2}"; touch -r /tmp/.mtime "$1"; }
keep_mtime $TD/size sh -c "echo 'more straw' >> $TD/size"
keep_mtime $TD/digest sed -i 's/straw/STRAW/' $TD/digest
chmod 0600 $TD/mode
chown nobody $TD/owner
chgrp nobody $TD/group
touch -d '2026-02-12 03:00:00' $TD/mtime
setcap cap_net_raw+ep $TD/caps
rm -f $TD/gone
ln -sfn digest $TD/link
echo 'stance = berserk' >> /etc/training-dummy.conf

# Diagnosis (診断 shindan) scenarios: plain rpm installs outside the repository, before the story starts,
# so dnf history and the Dojo repository stay unchanged.
rpmbuild -bb "${BUILD_DEFINES[@]}" --define "ink_version 1.0" /dojo/specs/ink-stone.spec >/dev/null 2>&1
mkdir -p /root/ink && mv /root/rpmbuild/RPMS/noarch/ink-stone-1.0-1.noarch.rpm /root/ink/
rpmbuild -bb "${BUILD_DEFINES[@]}" --define "ink_version 2.0" /dojo/specs/ink-stone.spec >/dev/null 2>&1
rpmbuild -bb "${BUILD_DEFINES[@]}" /dojo/specs/lantern.spec >/dev/null 2>&1
SOURCE_DATE_EPOCH=1767571200 rpm -i --quiet /root/ink/ink-stone-1.0-1.noarch.rpm
SOURCE_DATE_EPOCH=1767571200 rpm -i --quiet /root/rpmbuild/RPMS/noarch/lantern-1.0-1.noarch.rpm
# A config change that vanishes on update: plain %config is replaced and the edit moved to .rpmsave.
echo 'grind = gentle  # the Sensei likes it slow' >> /etc/ink-stone/ink.conf
SOURCE_DATE_EPOCH=1767657600 rpm -U --quiet /root/rpmbuild/RPMS/noarch/ink-stone-2.0-1.noarch.rpm 2>/dev/null
rm -rf /root/ink
# A binary that is missing although its package is installed.
rm -f /usr/bin/lantern
# sshd won't start: a broken hand edit of its config.
echo 'PermitRootLogin ninja' >> /etc/ssh/sshd_config

# Planted anomalies, revealed by rpm -V.
echo 'mode = berserk' >> /etc/katana.conf
chmod 0777 /usr/bin/smoke-bomb
rm -f /usr/share/shuriken/stars

# Planted files that no package owns, revealed by rpm -qf.
mkdir -p /usr/local/bin
printf '#!/bin/sh\necho "The Clan is watching"\n' > /usr/local/bin/ninja-backdoor
chmod 0755 /usr/local/bin/ninja-backdoor
printf 'loyalty = clan\n' > /etc/ninja-pact.conf

# A package file of the Dependency Hell Clan, left on the doorstep.
cp "$DOJO_REPO"/dark-scroll-6.6.6-1.noarch.rpm /root/
cp "$DOJO_REPO"/katana-2.0-1.noarch.rpm /root/

# Signatures: the Sensei seals a copy of katana with a throwaway key and trusts that key.
# A second copy of the sealed package is tampered with after signing.
export GNUPGHOME=/root/.gnupg
gpg --batch --quiet --passphrase '' --quick-gen-key 'Dojo Sensei <sensei@dojo.example>' rsa3072 sign never 2>/dev/null
gpg --batch --quiet --armor --export sensei@dojo.example > /root/RPM-GPG-KEY-dojo
mkdir -p /root/sealed /root/tampered
cp "$DOJO_REPO"/katana-2.0-1.noarch.rpm /root/sealed/
rpmsign --quiet --define '_gpg_name sensei@dojo.example' --addsign /root/sealed/katana-2.0-1.noarch.rpm >/dev/null 2>&1
cp /root/sealed/katana-2.0-1.noarch.rpm /root/tampered/
size=$(stat -c %s /root/tampered/katana-2.0-1.noarch.rpm)
printf '\xff' | dd of=/root/tampered/katana-2.0-1.noarch.rpm bs=1 seek=$((size - 64)) conv=notrunc status=none
rpm --import /root/RPM-GPG-KEY-dojo

echo "Dojo ready"
