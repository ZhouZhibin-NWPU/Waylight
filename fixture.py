import struct,gzip,zipfile
rec=bytes([64,0,0,20,0,3,253,4,134,0,4,133,1,4,133])
for i in range(32):rec+=struct.pack('<BIii',0,1100000000+i,int((30+i*.001)/180*2**31),int(120/180*2**31))
fit=struct.pack('<BBHI4s',12,16,100,len(rec),b'.FIT')+rec+b'\x00\x00'
with zipfile.ZipFile('test.zip','w',compression=8) as z:
 z.writestr('activities/1.fit.gz',gzip.compress(fit))
 z.writestr('activities/2.gpx','<gpx><trk><trkseg><trkpt lat="30" lon="120"><time>2026-10-01T04:00:00Z</time></trkpt><trkpt lat="30.01" lon="120.01"/></trkseg></trk></gpx>')
 z.writestr('activities/3.tcx','<Activity Sport="Running"><Track><Trackpoint><Time>2025-10-01T04:00:00Z</Time><Position><LatitudeDegrees>30</LatitudeDegrees><LongitudeDegrees>120</LongitudeDegrees></Position></Trackpoint><Trackpoint><Position><LatitudeDegrees>30.012</LatitudeDegrees><LongitudeDegrees>120</LongitudeDegrees></Position></Trackpoint></Track></Activity>')
 z.writestr('activities.csv','Activity ID,Activity Date,Activity Name,Activity Type,Filename\n1,,FIT测试,Ride,activities/1.fit.gz\n2,,GPX测试,Ride,activities/2.gpx')
