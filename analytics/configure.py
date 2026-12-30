"""On the VM, accept an API key only via stdin over verified SSH."""
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.request
from report import NoRedirect


def enable(key):
    if not re.fullmatch('[0-9A-Za-z_-]{32}', key):
        raise ValueError()
    req = urllib.request.Request('https://api.us5.datadoghq.com/api/v1/validate',
                                 headers={'DD-API-KEY':key})
    with urllib.request.build_opener(NoRedirect).open(req,timeout=15) as result:
        if json.load(result).get('valid') is not True:
            raise ValueError()
    path = '/etc/cr1000-stats.env'
    with tempfile.NamedTemporaryFile(mode='w',dir='/etc',delete=False) as temp:
        temp.write('DD_API_KEY='+key+'\n')
    os.replace(temp.name,path)


if __name__ == '__main__':
    try:
        enable(sys.stdin.readline(128).strip())
    except Exception:
        sys.exit('No change. Check the Datadog US5 API key and retry in a minute.')
    if subprocess.run(['systemctl','start','cr1000-report.service']).returncode:
        sys.exit('Key validated. The first export failed. The server retries every five minutes.')
    print('Datadog accepted the CR1000 metrics. Allow a few minutes for dashboard data.')
