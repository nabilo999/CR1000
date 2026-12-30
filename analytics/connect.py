"""Interactive Windows setup. The secret never goes into a command argument."""
import getpass
import pathlib
import re
import subprocess
import sys
import warnings


def main():
    if not sys.stdin.isatty():
        sys.exit('Open Connect Datadog.cmd in your own Windows session.')
    warnings.simplefilter('error', getpass.GetPassWarning)
    print('CR1000 will send up to 42 aggregate metric series to Datadog US5 every five minutes.')
    print('Check your custom metrics allowance before enabling export. Close this window to cancel.')
    print('Use the API key from your Datadog organization. No application key is required.')
    key = getpass.getpass('Paste the API key here (input hidden), then press Enter: ').strip()
    if not re.fullmatch('[0-9A-Za-z_-]{32}', key):
        sys.exit('Expected a 32-character Datadog API key. No changes made.')
    root = pathlib.Path(__file__).resolve().parents[1]
    result = subprocess.run(['ssh','-T','-o','BatchMode=yes','-o','ConnectTimeout=12',
        '-o','StrictHostKeyChecking=yes','-o','UserKnownHostsFile=.tools/oci_known_hosts',
        '-F','.tools/analytics-ssh.conf','cr1000-analytics',
        'sudo -n python3 -B /opt/cr1000-stats/configure.py'],
        cwd=root,input=(key+'\n').encode('ascii'))
    return result.returncode


if __name__ == '__main__':
    sys.exit(main())
