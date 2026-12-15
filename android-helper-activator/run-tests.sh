#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="${TMPDIR:-/tmp}/bm-android-helper-tests"
rm -rf "$OUT"
mkdir -p "$OUT"
JAVAC="${JAVA_HOME:+$JAVA_HOME/bin/}javac"
JAVA="${JAVA_HOME:+$JAVA_HOME/bin/}java"
"$JAVAC" -encoding UTF-8 -d "$OUT" \
  "$ROOT"/app/src/main/java/uk/bmsupport/helperactivator/{AdbClient,DeviceDiscovery,DiscoveredDevice,ActivationFlow,SetupWizard}.java \
  "$ROOT"/tests/{AdbClientTest,DeviceDiscoveryTest,ActivationFlowTest,SetupWizardTest}.java
"$JAVA" -cp "$OUT" uk.bmsupport.helperactivator.ActivationFlowTest
"$JAVA" -cp "$OUT" uk.bmsupport.helperactivator.SetupWizardTest
"$JAVA" -cp "$OUT" uk.bmsupport.helperactivator.DeviceDiscoveryTest
"$JAVA" -cp "$OUT" uk.bmsupport.helperactivator.AdbClientTest
