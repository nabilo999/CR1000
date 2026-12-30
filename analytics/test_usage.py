import unittest
import json
from unittest.mock import patch
from configure import enable
from collector import connect, record, purge, DAY
from report import summary, metrics, report, submit


class Tests(unittest.TestCase):
    def setUp(self):
        self.db = connect(':memory:')
        self.base = dict(id='a'*32, tab='all', engaged=False, ms=0)
        self.at = DAY*100
        self.addCleanup(self.db.close)

    def send(self, delta=0, **fields):
        record(self.db, self.base | fields, self.at+delta)

    def test_returning(self):
        self.send()
        self.send(5, tab='arcade', ms=5000, engaged=True)
        self.send(1804, tab='birthday')
        self.send(3604, tab='arcade', ms=3000, engaged=True)
        self.send(3710,id='b'*32)
        day = summary(self.db,100,1)
        self.assertEqual([day[k] for k in ('visitors','returning','visits','new')],[2,1,3,2])
        self.assertEqual(day['tabs']['arcade']['average'],8)
        self.assertEqual(day['tabs']['all']['engaged'],0)
        self.send(DAY)
        self.assertEqual(summary(self.db,101,1)['returning'],1)
        self.assertEqual(summary(self.db,101,7)['visitors'],2)
        self.assertEqual(summary(self.db,101,7)['returning'],1)
        purge(self.db,190)
        self.assertEqual(summary(self.db,190,90)['visitors'],1)
        self.assertEqual(summary(self.db,190,90)['new'],0)

    def test_boundary(self):
        self.send(DAY-1)
        self.send(DAY)
        self.assertEqual(summary(self.db,101,7)['visits'],1)
        self.assertEqual(summary(self.db,101,1)['returning'],0)

    def test_safe(self):
        for fields in [dict(ms=-1),dict(id='a'),dict(ms=True),dict(ms=60001),dict(tab='other'),
                       dict(date='5-12'),dict(goal=1),dict(goal=3,outcome='skip'),dict(engaged=1)]:
            with self.assertRaises(ValueError):
                self.send(**fields)

    def test_datadog_aggregate_contract(self):
        self.send(goal=247,outcome='play')
        body=metrics(report(self.db,self.at)['periods'],self.at)
        with patch('urllib.request.build_opener') as opener:
            response=opener.return_value.open.return_value.__enter__.return_value
            response.status=202
            response.read.return_value=b'{"errors":[]}'
            submit('test-only',body)
            req=opener.return_value.open.call_args.args[0]
            self.assertEqual(req.full_url,'https://api.us5.datadoghq.com/api/v2/series')
            self.assertEqual(req.get_method(),'POST')
            self.assertEqual(json.loads(req.data),body)
            self.assertNotIn(b'test-only',req.data)
            response.status=403
            with self.assertRaises(RuntimeError):
                submit('test-only',body)

    def test_key_validation_precedes_storage(self):
        with patch('urllib.request.build_opener') as opener, patch('configure.tempfile.NamedTemporaryFile') as temp, patch('configure.os.replace') as replace:
            response=opener.return_value.open.return_value.__enter__.return_value
            response.read.return_value=b'{"valid":false}'
            with self.assertRaises(ValueError):
                enable('a'*32)
            temp.assert_not_called()
            response.read.return_value=b'{"valid":true}'
            enable('a'*32)
            replace.assert_called_once()

    def test_video_and_private_export(self):
        self.send(goal=20,outcome='play')
        self.send(goal=0,outcome='play')
        self.send(goal=3,outcome='fail')
        self.db.executemany("INSERT INTO checks VALUES(?,?,?,?)",[(self.at+t,'video',ok,50)
            for t,ok in [(0,1),(300,0),(600,0),(900,1)]])
        data = report(self.db,self.at)
        month = data['periods'][30]
        self.assertEqual(month['goals'],[(20,1)])
        self.assertEqual(month['failure_pct'],33.33)
        self.assertEqual(month['health']['video']['incidents'],1)
        self.assertEqual(month['health']['video']['minutes'],10)
        series = metrics(data['periods'],self.at)['series']
        self.assertLessEqual(len(series),42)
        self.assertNotIn('a'*32,json.dumps(data))
        self.assertNotIn('goal',json.dumps(series))
        self.assertEqual(len(series),len(set((r['metric'],str(r['tags'])) for r in series)))

if __name__ == '__main__':
    unittest.main()
