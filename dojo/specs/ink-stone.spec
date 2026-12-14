%{!?ink_version: %global ink_version 2.0}

Name:           ink-stone
Version:        %{ink_version}
Release:        1
Summary:        The Sensei's grinding stone for calligraphy ink
License:        MIT
URL:            https://dojo.example/ink-stone
BuildArch:      noarch

%description
Grinds ink for the shodo scrolls. Its config file is plain %%config, not noreplace.

%install
mkdir -p %{buildroot}%{_sysconfdir}/ink-stone
%if "%{ink_version}" == "2.0"
printf 'ink = sumi\ngrind = fast\n' > %{buildroot}%{_sysconfdir}/ink-stone/ink.conf
%else
printf 'ink = sumi\ngrind = slow\n' > %{buildroot}%{_sysconfdir}/ink-stone/ink.conf
%endif

%files
%dir %{_sysconfdir}/ink-stone
%config %{_sysconfdir}/ink-stone/ink.conf

%changelog
%if "%{ink_version}" == "2.0"
* Sun Mar 15 2026 Sensei - 2.0-1
- New default: grind = fast
%endif
* Mon Jan 05 2026 Sensei - 1.0-1
- First stone
