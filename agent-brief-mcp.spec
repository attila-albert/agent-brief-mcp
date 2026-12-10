Name:           agent-brief-mcp
Version:        0.1.0
Release:        1%{?dist}
Summary:        MCP server: make an AI coding agent write and check a six-line brief
License:        MIT
URL:            https://ninjabuilder.app
Source0:        server.mjs
Source1:        LICENSE
Source2:        README.md
BuildArch:      noarch
Requires:       nodejs >= 18

%description
An MCP server (stdio, no dependencies) that lets an AI coding agent write
and check a six-line project brief (For, Job, Done when, Out of scope,
Stack, Report) before it starts work. Made by the Ninja Builder Team.

%prep
cp %{SOURCE0} %{SOURCE1} %{SOURCE2} .

%install
install -Dm0755 server.mjs %{buildroot}%{_datadir}/%{name}/server.mjs
mkdir -p %{buildroot}%{_bindir}
ln -s %{_datadir}/%{name}/server.mjs %{buildroot}%{_bindir}/agent-brief-mcp

%files
%license LICENSE
%doc README.md
%{_datadir}/%{name}/server.mjs
%{_bindir}/agent-brief-mcp

%changelog
* Thu Dec 10 2026 Ninja Builder Team <support@ninjabuilder.app> - 0.1.0-1
- First package
