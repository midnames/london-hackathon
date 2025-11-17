.DEFAULT_GOAL: tcompile

tcompile:
	$(MAKE) -C timbear-contract/src tcompile

compile:
	$(MAKE) -C timbear-contract/src compile

.PHONY: tcompile compile