import zipfile,datetime,math
places=[(110.32,20.02),(110.93,19.68),(110.62,19.23),(110.39,18.80),(110.03,18.46),(109.5,18.25),(108.82,18.46),(108.65,19.10),(109.16,19.75),(109.74,19.91),(110.32,20.02)]
with zipfile.ZipFile('loop.zip','w',compression=8) as z:
 for i in range(10):
  x,y=places[i];u,v=places[i+1]
  points=[]
  for j in range(101):
   t=j/100
   d=math.sin(t*math.pi)*(.025*math.sin(9*t+i)+.006*math.sin(32*t+i))
   time=(datetime.datetime(2026,4,1+i,1)+datetime.timedelta(seconds=120*j)).isoformat()+'Z'
   points.append(f'<trkpt lon="{x+(u-x)*t+d}" lat="{y+(v-y)*t+d}"><time>{time}</time></trkpt>')
  z.writestr(f'{i}.gpx','<gpx><trk><name>模拟环岛 · 第 '+str(i+1)+' 段</name><type>cycling</type><trkseg>'+''.join(points)+'</trkseg></trk></gpx>')
