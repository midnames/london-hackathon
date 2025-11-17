
tcompile:
	cd timbear-contract/src && compact compile --skip-zk timbear.compact src/dist

compile:
	cd timbear-contract/src && compact compile timbear.compact src/dist