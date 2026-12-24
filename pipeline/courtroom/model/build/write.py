import sys; sys.argv=['castp.py']; s=open('castp.py').read(); i=s.index("    import people as M,cast as C,tunic"); import time,os,pickle; t=time.time()
exec("if 1:\n"+s[i:])
