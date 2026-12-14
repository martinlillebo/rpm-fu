Name:           lantern
Version:        1.0
Release:        1
Summary:        Paper lantern that lights the Dojo at night
License:        MIT
URL:            https://dojo.example/lantern
BuildArch:      noarch

%description
Run lantern to light the Dojo.

%install
mkdir -p %{buildroot}%{_bindir}
cat > %{buildroot}%{_bindir}/lantern <<'EOS'
#!/bin/sh
echo "The Dojo is lit."
EOS
chmod 0755 %{buildroot}%{_bindir}/lantern

%files
%{_bindir}/lantern

%changelog
* Mon Jan 05 2026 Sensei - 1.0-1
- First light
