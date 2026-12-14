%{!?katana_version: %global katana_version 2.0}

Name:           katana
Version:        %{katana_version}
Release:        1
Summary:        The blade of the Dojo
License:        MIT
URL:            https://dojo.example/katana
BuildArch:      noarch
Requires:       shuriken >= 1.0
Recommends:     whetstone
Provides:       blade = %{version}
Conflicts:      rusty-katana

%description
One blade. One cut. Zero unresolved dependencies.

%install
mkdir -p %{buildroot}%{_bindir} %{buildroot}%{_sysconfdir} %{buildroot}%{_datadir}/katana
cat > %{buildroot}%{_bindir}/katana <<'EOF'
#!/bin/sh
echo "SLASH!"
EOF
chmod 0755 %{buildroot}%{_bindir}/katana
printf 'edge = sharp\nmode = calm\n' > %{buildroot}%{_sysconfdir}/katana.conf
printf 'iai\nkesagiri\n' > %{buildroot}%{_datadir}/katana/moves.txt

%post
echo "The blade is drawn."

%files
%{_bindir}/katana
%config(noreplace) %{_sysconfdir}/katana.conf
%{_datadir}/katana/

%changelog
%if "%{katana_version}" == "2.0"
* Fri Mar 13 2026 Sensei - 2.0-1
- Sharpened the edge
- Fixed CVE-NINJA-0042 (rusty tsuba)
%endif
* Thu Jan 08 2026 Sensei - 1.0-1
- First forging
