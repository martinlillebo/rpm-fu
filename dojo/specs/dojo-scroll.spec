Name:           dojo-scroll
Version:        1.0
Release:        1
Summary:        The wisdom of the Dojo
License:        MIT
URL:            https://dojo.example/dojo-scroll
BuildArch:      noarch
Requires:       katana
Provides:       wisdom = %{version}
Obsoletes:      old-scroll < 1.0

%description
Ancient wisdom, packaged.

%install
mkdir -p %{buildroot}%{_datadir}/dojo-scroll
printf 'Read the output.\n' > %{buildroot}%{_datadir}/dojo-scroll/wisdom.txt

%files
%{_datadir}/dojo-scroll/

%changelog
* Sun Mar 01 2026 Sensei - 1.0-1
- Written by candlelight
