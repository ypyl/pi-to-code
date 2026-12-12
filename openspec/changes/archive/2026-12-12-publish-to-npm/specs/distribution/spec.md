# distribution Specification

## Purpose

Install and run the migration tool without cloning its repository, and ship a
new version from a tag.

## ADDED Requirements

### Requirement: Install without a clone

The published package SHALL install from the public npm registry and run its CLI
on Node 22.20 or newer.

#### Scenario: The package runs from its tarball

- **WHEN** the package tarball is installed in an empty project
- **THEN** the CLI prints usage and exits 0

### Requirement: A release names its version

A release SHALL be published from a tag named `pi-to-opencode-v<semver>` whose
version has a matching changelog heading.

#### Scenario: A release tag must match the changelog

- **WHEN** a tag names a version with no changelog heading
- **THEN** the release check fails and nothing is published

### Requirement: The package carries only what it needs

The published package SHALL contain the built CLI, its runtime modules, the
README, and the license, and SHALL NOT contain tests or sources.

#### Scenario: The package excludes tests

- **WHEN** the package is packed
- **THEN** the file list has the built CLI and no test files
